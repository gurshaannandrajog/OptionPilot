import { normalizeInput } from './adapters';
import { BoundedCache } from './boundedCache';
import type { Adapter, ManualInput, Rejection } from './adapters';
import { isTimestamp, observationTime, purposes, utcOffset } from './contracts';
import type { Dataset, Metric, Observation, Purpose, Series } from './contracts';
import { canonicalKey, freeze, permits, positiveInteger } from './registry';
import type { FeedRegistry } from './registry';

export interface Range {
  readonly fromMs: number;
  readonly toMs: number;
}

export interface Query extends Range {
  readonly seriesId: string;
  readonly purpose: Purpose;
  readonly asOfMs?: number;
  readonly limit?: number;
  readonly includeOpen?: boolean;
  readonly signal?: AbortSignal;
}

export type LatestQuery = Omit<Query, 'limit'>;
export type QueryReason = 'invalid-query' | 'cancelled' | 'unknown-series' | 'permission-denied'
  | 'unsupported-calendar' | 'no-observations' | 'availability-unknown' | 'truncated';
export type Freshness = 'fresh' | 'stale' | 'unknown' | 'not-applicable';

export interface QueryResult {
  readonly status: 'available' | 'missing' | 'unsupported' | 'invalid';
  readonly observations: readonly Observation[];
  readonly reasons: readonly QueryReason[];
  readonly source: { readonly dataset: Dataset; readonly series: Series; readonly metric: Metric } | null;
  readonly access: { readonly purpose: Purpose; readonly asOfMs: number | null } | null;
  readonly freshness: Freshness;
  readonly coverage: {
    readonly requested: Range;
    readonly returned: { readonly firstMs: number; readonly lastMs: number } | null;
    readonly assessedToMs: number | null;
    readonly gaps: readonly Range[];
    readonly completeness: 'complete' | 'partial' | 'unknown';
    readonly truncated: boolean;
    readonly eligibleCount: number;
  };
}

export interface QueryPort {
  query(request: Query): QueryResult | Promise<QueryResult>;
  latest(request: LatestQuery): QueryResult | Promise<QueryResult>;
}

export interface IngestionResult {
  readonly accepted: number;
  readonly duplicate: number;
  readonly rejected: number;
  readonly issues: readonly { readonly index: number; readonly reason: Rejection }[];
}

interface Cell {
  readonly time: number;
  readonly key: string;
  readonly versions: Observation[];
}

function normalizedContent(observation: Observation): string {
  const { ingestedAtMs: _ingestedAtMs, ingestionSequence: _ingestionSequence, ...metadata } = observation.metadata;
  return canonicalKey({ ...observation, metadata });
}

function revisionTransition(previous: Observation, next: Observation): Rejection | undefined {
  const finalized = previous.metadata.finality !== 'preliminary';
  if ((finalized && next.metadata.finality === 'preliminary')
    || (previous.kind === 'candle' && next.kind === 'candle' && previous.closed && !next.closed)) {
    return 'finality-regression';
  }
}

function eligibleVersion(versions: readonly Observation[], cutoff: number,
  strict: boolean, includeOpen: boolean): { selected?: Observation; uncertain: boolean } {
  let uncertain = false;
  for (let index = versions.length - 1; index >= 0; index--) {
    const observation = versions[index];
    const { availableAtMs } = observation.metadata;
    if (observation.kind === 'candle' && (observation.closed ? observation.endMs > cutoff : !includeOpen || strict)) continue;
    if (availableAtMs === null && strict) {
      uncertain = true;
      continue;
    }
    if (availableAtMs !== null && availableAtMs > cutoff) continue;
    return { selected: observation, uncertain };
  }
  return { uncertain };
}

function freshness(observation: Observation | undefined, metric: Metric, cutoff: number): Freshness {
  if (!metric.freshness) return 'not-applicable';
  if (!observation) return 'unknown';
  const { basis, maxAgeMs } = metric.freshness;
  const reference = basis === 'availability' ? observation.metadata.availableAtMs
    : basis === 'periodEnd' && observation.kind === 'candle'
      ? (observation.closed ? observation.endMs : null) : observationTime(observation);
  if (reference === null) return 'unknown';
  return cutoff - reference <= maxAgeMs ? 'fresh' : 'stale';
}

function cadenceCoverage(observations: readonly Observation[], request: Range, series: Series, metric: Metric,
  cutoff: number): { gaps: Range[]; assessedToMs: number | null } {
  if (series.interval?.kind !== 'utc') return { gaps: [], assessedToMs: null };
  const { durationMs: duration } = series.interval;
  const offset = utcOffset(duration);
  const firstSlot = Math.ceil((request.fromMs - offset) / duration) * duration + offset;
  const latestSlot = Math.floor((cutoff - offset) / duration) * duration + offset;
  const boundary = metric.shape === 'candle' ? latestSlot : latestSlot + duration;
  const assessedToMs = Math.max(request.fromMs, Math.min(request.toMs, boundary));
  const missing: Range[] = [];
  let cursor = firstSlot;
  for (const observation of observations) {
    const time = observationTime(observation);
    if (time >= assessedToMs) break;
    if (time < cursor) continue;
    if (time > cursor) missing.push({ fromMs: cursor, toMs: time });
    cursor = time + duration;
  }
  if (cursor < assessedToMs) missing.push({ fromMs: cursor, toMs: assessedToMs });
  return { gaps: missing, assessedToMs };
}

function emptyResult(request: Range, status: 'unsupported' | 'invalid', reason: QueryReason): QueryResult {
  return freeze({
    status, observations: [], reasons: [reason], source: null, access: null, freshness: 'unknown',
    coverage: {
      requested: { fromMs: request.fromMs, toMs: request.toMs }, returned: null, assessedToMs: null, gaps: [],
      completeness: 'unknown', truncated: false, eligibleCount: 0,
    },
  });
}

export class MemoryFeedRepository implements QueryPort {
  private readonly buffers = new Map<string, { cells: Map<string, Cell>; version: number }>();
  private readonly reads: BoundedCache<QueryResult>;
  private records = 0;

  constructor(private readonly registry: FeedRegistry, private readonly clock: () => number,
    private readonly capacity = 10_000, private readonly maxQueryLimit = 1_000, maxCachedReads = 64) {
    if (!positiveInteger(capacity) || !positiveInteger(maxQueryLimit)) throw new Error('invalid-repository-limit');
    this.reads = new BoundedCache(maxCachedReads);
  }

  ingestManual(seriesId: string, inputs: readonly ManualInput[]): IngestionResult {
    return this.ingest(seriesId, 'manual', inputs);
  }

  ingest(seriesId: string, adapter: Adapter, inputs: readonly unknown[]): IngestionResult {
    const nowMs = this.clock();
    const issues: { index: number; reason: Rejection }[] = [];
    let accepted = 0;
    let duplicate = 0;
    for (let index = 0; index < inputs.length; index++) {
      const normalized = normalizeInput(this.registry, seriesId, adapter, inputs[index], nowMs);
      const outcome = 'reason' in normalized ? normalized.reason : this.insert(normalized.observation);
      if (outcome === 'accepted') accepted++;
      else if (outcome === 'duplicate') duplicate++;
      else issues.push({ index, reason: outcome });
    }
    return freeze({ accepted, duplicate, rejected: issues.length, issues });
  }

  query(request: Query): QueryResult { return this.read(request, false); }

  latest(request: LatestQuery): QueryResult { return this.read(request, true); }

  private insert(observation: Observation): 'accepted' | 'duplicate' | Rejection {
    const { seriesId, revision } = observation.metadata;
    const time = observationTime(observation);
    const key = canonicalKey([time, observation.kind === 'scalar' ? observation.eventId : null]);
    const buffer = this.buffers.get(seriesId);
    const cell = buffer?.cells.get(key);
    const versions = cell?.versions ?? [];
    const same = versions.find(item => item.metadata.revision.id === revision.id);
    if (same) return normalizedContent(same) === normalizedContent(observation) ? 'duplicate' : 'revision-conflict';

    let position = versions.length;
    if (versions.length) {
      if (revision.order === null || versions[0].metadata.revision.order === null) return 'revision-order-unknown';
      const order = revision.order;
      const next = versions.findIndex(item => item.metadata.revision.order! >= order);
      if (next >= 0) {
        position = next;
        if (versions[next].metadata.revision.order === order) return 'revision-conflict';
      }
      const previous = versions[position - 1];
      const successor = versions[position];
      const violation = (previous && revisionTransition(previous, observation))
        || (successor && revisionTransition(observation, successor));
      if (violation) return violation;
    }

    if (this.records >= this.capacity) return 'capacity';
    const retained = freeze({ ...observation, metadata: {
      ...observation.metadata, ingestionSequence: this.records + 1,
    } });
    versions.splice(position, 0, retained);
    this.records++;
    const target = buffer ?? { cells: new Map<string, Cell>(), version: 0 };
    if (!cell) target.cells.set(key, { time, key, versions });
    target.version = this.records;
    if (!buffer) this.buffers.set(seriesId, target);
    return 'accepted';
  }

  private read(request: Query, latest: boolean): QueryResult {
    const { fromMs, toMs, asOfMs, seriesId, purpose, signal, includeOpen } = request;
    const limit = request.limit === undefined ? this.maxQueryLimit : request.limit;
    const nowMs = this.clock();
    if (!isTimestamp(nowMs) || !isTimestamp(fromMs) || !isTimestamp(toMs) || fromMs >= toMs
      || (asOfMs !== undefined && (!isTimestamp(asOfMs) || asOfMs > nowMs))
      || !positiveInteger(limit) || limit > this.maxQueryLimit
      || (includeOpen !== undefined && typeof includeOpen !== 'boolean') || typeof seriesId !== 'string'
      || !purposes.includes(purpose)) return emptyResult(request, 'invalid', 'invalid-query');
    if (signal?.aborted) return emptyResult(request, 'invalid', 'cancelled');
    const series = this.registry.getSeries(seriesId);
    if (!series) return emptyResult(request, 'unsupported', 'unknown-series');
    const dataset = this.registry.getDataset(series.datasetId)!;
    const metric = this.registry.getMetric(series.metricId)!;
    if (!permits(dataset, purpose, nowMs)) return emptyResult(request, 'unsupported', 'permission-denied');
    if (series.interval?.kind === 'session') return emptyResult(request, 'unsupported', 'unsupported-calendar');

    const cutoff = asOfMs ?? nowMs;
    const strict = asOfMs !== undefined;
    const buffer = this.buffers.get(seriesId);
    const cacheKey = canonicalKey([seriesId, buffer?.version ?? 0, purpose, fromMs, toMs, cutoff, strict,
      latest, includeOpen === true, limit]);
    const cached = this.reads.get(cacheKey);
    if (cached) return cached;
    const eligible: Observation[] = [];
    let uncertain = false;
    const cells = [...(buffer?.cells.values() ?? [])]
      .filter(cell => cell.time >= fromMs && cell.time < toMs && cell.time <= cutoff)
      .sort((a, b) => a.time - b.time || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    for (const cell of cells) {
      const version = eligibleVersion(cell.versions, cutoff, strict, includeOpen === true);
      if (version.selected) eligible.push(version.selected);
      uncertain ||= version.uncertain;
    }

    const observations = latest ? eligible.slice(-1) : eligible.slice(0, limit);
    const first = observations[0];
    const last = observations.at(-1);
    const truncated = !latest && observations.length < eligible.length;
    const { gaps, assessedToMs } = cadenceCoverage(eligible, request, series, metric, cutoff);
    const reasons: QueryReason[] = [];
    if (!observations.length) reasons.push('no-observations');
    if (uncertain || observations.some(observation => observation.metadata.availableAtMs === null)) reasons.push('availability-unknown');
    if (truncated) reasons.push('truncated');
    const completeness = gaps.length || truncated || (assessedToMs !== null && assessedToMs < toMs)
      || observations.some(value => value.kind === 'candle' && !value.closed)
      ? 'partial' : series.interval?.kind === 'utc' && first && !uncertain && !strict ? 'complete' : 'unknown';
    const result: QueryResult = freeze({
      status: observations.length ? 'available' : 'missing',
      observations, reasons, source: { dataset, series, metric }, access: { purpose, asOfMs: asOfMs ?? null },
      freshness: dataset.origin === 'synthetic' ? 'not-applicable' : freshness(last, metric, cutoff),
      coverage: {
        requested: { fromMs, toMs }, returned: first && last ? { firstMs: observationTime(first), lastMs: observationTime(last) } : null,
        gaps, assessedToMs, completeness, truncated, eligibleCount: eligible.length,
      },
    });
    return this.reads.set(cacheKey, result);
  }
}
