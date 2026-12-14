import { BoundedCache } from '../../data/boundedCache';
import { dayMs, isTimestamp, isUtcBoundary } from '../../data/contracts';
import type { Candle, ObservationReference, Purpose, QualityFlag, Unit } from '../../data/contracts';
import { canonicalKey, freeze, isRecord, matchesFields, permits } from '../../data/registry';
import type { QueryResult } from '../../data/repository';
import { isRevision } from '../../data/validation';
import { calculateSegment } from './formulas';
import { definitions, lengthIn, methodologyVersion } from './definitions';
import type { Numeric, Reason, Request } from './definitions';

export const maxIndicatorBars = 1_000;

export interface CalculationAccess {
  readonly purpose: Purpose;
  readonly nowMs: number;
}

export interface IndicatorPoint {
  readonly timeMs: number;
  readonly endMs: number;
  readonly availableAtMs: number | null;
  readonly segmentStartMs: number;
  readonly value: number | null;
  readonly reason: Reason | null;
}

export interface IndicatorResult {
  readonly status: 'available' | 'missing' | 'invalid' | 'unsupported';
  readonly reason: Reason | null;
  readonly channels: Readonly<Record<string, readonly IndicatorPoint[]>>;
  readonly input: Readonly<{
    source: NonNullable<QueryResult['source']>;
    coverage: QueryResult['coverage'];
    purpose: Purpose;
    asOfMs: number | null;
    seedStartMs: number | null;
    anchor: number | 'UTC day' | null;
    lineage: readonly ObservationReference[];
    quality: readonly QualityFlag[];
    calculatedAtMs: number;
  }> | null;
  readonly request: Request | null;
  readonly methodVersion: typeof methodologyVersion;
  readonly unit: Unit | { readonly kind: 'ratio' } | null;
}

function unavailable(reason: Reason, status: IndicatorResult['status'] = 'invalid'): IndicatorResult {
  return freeze({ status, reason, methodVersion: methodologyVersion, channels: {}, input: null, request: null, unit: null });
}

export function validRequest(request: Request): boolean {
  if (!isRecord(request) || typeof request.id !== 'string' || !Object.hasOwn(definitions, request.id)) return false;
  switch (request.id) {
    case 'MACD': return lengthIn(request.fast) && lengthIn(request.slow) && request.fast < request.slow && lengthIn(request.signal, 1);
    case 'Bollinger Bands': return lengthIn(request.period) && Number.isFinite(request.multiplier)
      && request.multiplier > 0 && request.multiplier <= 10;
    case 'Stochastic RSI': return lengthIn(request.rsi) && lengthIn(request.stochastic)
      && lengthIn(request.k, 1) && lengthIn(request.d, 1);
    case 'OBV': return isTimestamp(request.anchorMs);
    case 'VWAP':
    case 'Volume': return true;
    default: return lengthIn(request.period);
  }
}

function authorized(query: QueryResult, access: CalculationAccess): boolean {
  const dataset = query.source?.dataset;
  if (!dataset || query.access?.purpose !== 'derivedCalculation'
    || !permits(dataset, 'derivedCalculation', access.nowMs) || !permits(dataset, access.purpose, access.nowMs)) return false;
  const outward = ['publicDisplay', 'commercialUse', 'export', 'derivedDistribution'].includes(access.purpose);
  return !outward || permits(dataset, 'derivedDistribution', access.nowMs);
}

function validCandle(value: QueryResult['observations'][number], source: NonNullable<QueryResult['source']>,
  duration: number, cutoff: number, strict: boolean, range: QueryResult['coverage']['requested']): value is Candle {
  if (value.kind !== 'candle' || value.version !== 1 || value.closed !== true
    || !['final', 'revised'].includes(value.metadata.finality) || !isRevision(value.metadata.revision)
    || value.metadata.seriesId !== source.series.id || value.metadata.datasetId !== source.dataset.id
    || value.metadata.origin !== source.dataset.origin || !matchesFields(value.unit, source.series.unit)
    || !source.series.interval || !matchesFields(value.interval, source.series.interval)
    || !isTimestamp(value.startMs) || value.startMs < range.fromMs || value.startMs >= range.toMs
    || !isTimestamp(value.endMs) || !isUtcBoundary(value.startMs, duration)
    || value.endMs - value.startMs !== duration || value.endMs > cutoff) return false;
  const available = value.metadata.availableAtMs;
  return (available === null ? !strict : isTimestamp(available) && available >= value.endMs && available <= cutoff)
    && [value.open, value.high, value.low, value.close].every(Number.isFinite)
    && value.high >= Math.max(value.open, value.close, value.low) && value.low <= Math.min(value.open, value.close, value.high)
    && (value.baseVolume === null || (Number.isFinite(value.baseVolume) && value.baseVolume >= 0));
}

function outputPoint(bar: Candle, value: Numeric, availability: number | null, segmentStartMs: number): IndicatorPoint {
  return {
    timeMs: bar.startMs, endMs: bar.endMs, availableAtMs: availability, segmentStartMs,
    value: typeof value === 'number' ? value : null,
    reason: typeof value === 'number' ? null : value,
  };
}

function latestAvailability(availability: number | null, next: number | null) {
  return availability === null || next === null ? null : Math.max(availability, next);
}

function availabilityFor(segment: readonly Candle[], request: Request): (number | null)[] {
  let prefix: number | null = 0;
  let dayStart: number | undefined;
  return segment.map((bar, index) => {
    const available = bar.metadata.availableAtMs;
    switch (request.id) {
      case 'Volume': return available;
      case 'SMA':
      case 'Bollinger Bands':
        return segment.slice(Math.max(0, index + 1 - request.period), index + 1)
          .reduce<number | null>((max, item) => latestAvailability(max, item.metadata.availableAtMs), available);
      case 'OBV':
        if (bar.startMs < request.anchorMs) return null;
        if (bar.startMs === request.anchorMs) prefix = available;
        break;
      case 'VWAP': {
        const day = Math.floor(bar.startMs / dayMs) * dayMs;
        if (day !== dayStart) {
          dayStart = day;
          prefix = available;
        }
        break;
      }
    }
    prefix = index === 0 && request.id !== 'OBV' ? available : latestAvailability(prefix, available);
    return prefix;
  });
}

export function calculateIndicator(query: QueryResult, request: Request, access: CalculationAccess): IndicatorResult {
  if (!validRequest(request)) return unavailable('invalid-parameters');
  if (!authorized(query, access) || !query.source || !query.access) return unavailable('permission-denied', 'unsupported');
  if (query.coverage.truncated || query.coverage.eligibleCount > query.observations.length
    || query.observations.length > maxIndicatorBars) return unavailable('truncated-input', 'missing');
  const { source } = query;
  const interval = source.series.interval;
  const unit = source.series.unit;
  if (interval?.kind !== 'utc' || unit.kind !== 'price' || unit.per !== 'base' || source.metric.shape !== 'candle'
    || (request.id === 'VWAP' && (interval.durationMs >= dayMs || dayMs % interval.durationMs !== 0))) {
    return unavailable('unsupported-interval', 'unsupported');
  }

  const asOfMs = query.access.asOfMs;
  const cutoff = asOfMs ?? access.nowMs;
  const range = query.coverage.requested;
  if (!isTimestamp(cutoff) || cutoff > access.nowMs || !isTimestamp(range.fromMs)
    || !isTimestamp(range.toMs) || range.fromMs >= range.toMs) return unavailable('ineligible-input');
  const segments: Candle[][] = [];
  const lineage: ObservationReference[] = [];
  const quality = new Set<QualityFlag>();
  let previous: Candle | undefined;
  for (const observation of query.observations) {
    if (!validCandle(observation, source, interval.durationMs, cutoff, asOfMs !== null, range)
      || (previous && observation.startMs < previous.endMs)) return unavailable('ineligible-input');
    if (!previous || observation.startMs > previous.endMs) segments.push([]);
    segments[segments.length - 1].push(observation);
    lineage.push({ seriesId: observation.metadata.seriesId, atMs: observation.startMs,
      eventId: null, revisionId: observation.metadata.revision.id });
    for (const flag of observation.metadata.quality) quality.add(flag);
    previous = observation;
  }

  const channels: Record<string, IndicatorPoint[]> = {};
  for (const [index, segment] of segments.entries()) {
    const start = segment[0].startMs;
    const prior = segments[index - 1]?.at(-1);
    const available = availabilityFor(segment, request);
    for (const [name, values] of Object.entries(calculateSegment(segment, request))) {
      const output = channels[name] ?? (channels[name] = []);
      if (prior) output.push({ timeMs: prior.endMs, endMs: start, availableAtMs: null, segmentStartMs: start, value: null, reason: 'gap' });
      for (const [i, value] of values.entries()) output.push(outputPoint(segment[i], value, available[i], start));
    }
  }

  const expected = definitions[request.id];
  const primary = expected.channels.flatMap(name => channels[name] ?? []);
  const hasValue = primary.some(point => point.value !== null);
  const meaningful = primary.slice().reverse().find(point => point.reason !== 'warm-up' && point.reason !== 'gap')?.reason;
  const outputUnit = expected.unit === 'ratio' ? { kind: 'ratio' } as const : expected.unit === 'base'
    ? { kind: 'quantity', basis: 'base', referenceId: unit.denominatorId } as const : unit;
  return freeze({
    status: hasValue ? 'available' : 'missing',
    reason: hasValue ? null : meaningful ?? 'insufficient-history',
    channels, request: { ...request }, methodVersion: methodologyVersion, unit: outputUnit,
    input: { source, coverage: query.coverage, purpose: access.purpose, asOfMs,
      calculatedAtMs: access.nowMs, seedStartMs: segments[0]?.[0].startMs ?? null,
      anchor: request.id === 'OBV' ? request.anchorMs : request.id === 'VWAP' ? 'UTC day' : null,
      lineage, quality: [...quality] },
  });
}

export function createIndicatorEngine(capacity = 32) {
  const results = new BoundedCache<IndicatorResult>(capacity);
  const inputs = new WeakMap<QueryResult, string>();
  return {
    calculate(query: QueryResult, request: Request, access: CalculationAccess): IndicatorResult {
      if (!validRequest(request) || !authorized(query, access)) return calculateIndicator(query, request, access);
      let input = inputs.get(query);
      if (!input) {
        input = canonicalKey([query.source?.series.id, query.source?.dataset.rights, query.access, query.coverage,
          query.observations.map(value => [value.version, value.metadata.revision, value.metadata.ingestionSequence,
            value.metadata.availableAtMs, value.metadata.finality, value.metadata.seriesId, value.metadata.datasetId,
            value.metadata.origin, value.unit,
            value.kind === 'candle' ? [value.startMs, value.endMs, value.closed, value.interval] : value.atMs])]);
        inputs.set(query, input);
      }
      // An unspecified information cutoff depends on the current clock.
      const implicitCutoff = query.access?.asOfMs === null ? access.nowMs : null;
      if (query.access?.asOfMs != null && query.access.asOfMs > access.nowMs) return unavailable('ineligible-input');
      const key = canonicalKey([methodologyVersion, input, access.purpose, implicitCutoff, request]);
      return results.load(key, () => calculateIndicator(query, request, access));
    },
  };
}
