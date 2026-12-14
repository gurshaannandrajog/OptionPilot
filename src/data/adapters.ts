import { isTimestamp } from './contracts';
import type { CandleValues, Dataset, Finality, Measurement, Metric, Observation, ObservationMetadata, QualityFlag, Series, Unit } from './contracts';
import { freeze, isFiniteNumber, isId, isRecord, matchesFields, permits } from './registry';
import type { FeedRegistry } from './registry';
import { candleFields, finalities, isRevision, measurements, validCandleTime, validCandleValues,
  validScalarTime, validScalarValue } from './validation';

interface NativeHeader {
  readonly version: 1;
  readonly unit: Unit;
  readonly availableAtMs: number | null;
  readonly revision: ObservationMetadata['revision'];
  readonly finality: Finality;
  readonly measurement?: Measurement;
}

export type ManualInput = NativeHeader & (
  | { readonly kind: 'scalar'; readonly atMs: number; readonly value: number;
      readonly periodStartMs?: number | null; readonly eventId?: string | null }
  | { readonly kind: 'candle'; readonly startMs: number; readonly endMs: number; readonly closed: boolean }
      & Pick<CandleValues, 'open' | 'high' | 'low' | 'close'>
      & Partial<Omit<CandleValues, 'open' | 'high' | 'low' | 'close'>>
);

export type Adapter = 'synthetic' | 'manual' | 'recorded';
export type Rejection = 'unknown-series' | 'permission-denied' | 'unsupported-origin' | 'unsupported-calendar'
  | 'invalid-format' | 'invalid-identity' | 'invalid-unit' | 'invalid-time' | 'invalid-revision'
  | 'invalid-value' | 'revision-conflict' | 'revision-order-unknown' | 'finality-regression' | 'capacity';

export type Normalization = { readonly observation: Observation } | { readonly reason: Rejection };

export function secondsToUtcMs(seconds: unknown): number | undefined {
  if (typeof seconds !== 'number' || !Number.isSafeInteger(seconds)) return undefined;
  const ms = seconds * 1000;
  return isTimestamp(ms) ? ms : undefined;
}

function parseDecimal(value: unknown, divisor = 1): number | undefined {
  if (typeof value !== 'string' || !/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) return undefined;
  const result = Number(value) / divisor;
  if (!isFiniteNumber(result) || (result === 0 && /[1-9]/.test(value))) return undefined;
  return result;
}

function parseCount(value: unknown): number | undefined {
  return typeof value === 'string' && /^(?:0|[1-9]\d*)$/.test(value) ? parseDecimal(value) : undefined;
}

function sourceMatches(registry: FeedRegistry, providerId: string | null, series: Series,
  input: Record<string, unknown>): boolean {
  if (series.subject.kind !== 'instrument') return input.symbol === undefined && input.mappingVersion === undefined;
  return !!providerId && typeof input.symbol === 'string' && isId(input.mappingVersion)
    && registry.resolveSymbol(providerId, input.mappingVersion, input.symbol) === series.subject.id;
}

export function normalizeInput(registry: FeedRegistry, seriesId: string, adapter: Adapter,
  input: unknown, nowMs: number): Normalization {
  const series = registry.getSeries(seriesId);
  if (!series) return { reason: 'unknown-series' };
  const dataset = registry.getDataset(series.datasetId)!;
  const metric = registry.getMetric(series.metricId)!;
  if (!permits(dataset, 'acquire', nowMs) || !permits(dataset, 'retain', nowMs)) return { reason: 'permission-denied' };
  const compatible = adapter === 'recorded' ? series.origin === 'synthetic' || series.origin === 'provider'
    : (adapter === 'manual' || adapter === 'synthetic') && adapter === series.origin;
  if (!compatible) return { reason: 'unsupported-origin' };
  if (series.interval?.kind === 'session') return { reason: 'unsupported-calendar' };
  try {
    return decodeInput(registry, series, dataset, metric, adapter === 'recorded', input, nowMs);
  } catch {
    // Programmatic callers can supply accessors or proxies. Do not expose input contents in diagnostics.
    return { reason: 'invalid-format' };
  }
}

function decodeInput(registry: FeedRegistry, series: Series, dataset: Dataset, metric: Metric, recorded: boolean,
  input: unknown, nowMs: number): Normalization {
  if (!isRecord(input) || input.version !== (recorded ? 'recorded-v1' : 1) || input.kind !== metric.shape) {
    return { reason: 'invalid-format' };
  }
  if (recorded && !sourceMatches(registry, dataset.providerId, series, input)) return { reason: 'invalid-identity' };
  if (!matchesFields(input.unit, series.unit)) return { reason: 'invalid-unit' };
  if (recorded && !['decimal', 'percent'].some(encoding => encoding === input.encoding)) return { reason: 'invalid-unit' };
  const percent = recorded && input.encoding === 'percent';
  if (percent && series.unit.kind !== 'decimal') return { reason: 'invalid-unit' };
  const count = series.unit.kind === 'count';
  const availableAt = recorded ? input.publishedSeconds : input.availableAtMs;
  const availableAtMs = availableAt === null ? null : recorded ? secondsToUtcMs(availableAt) : availableAt;
  if (availableAtMs !== null && (!isTimestamp(availableAtMs) || availableAtMs > nowMs)) return { reason: 'invalid-time' };
  const revision = input.revision;
  if (!isRevision(revision) || !finalities.some(value => value === input.finality)) return { reason: 'invalid-revision' };
  const finality = input.finality as Finality;
  if (finality === 'revised' && revision.order === null) return { reason: 'invalid-revision' };
  const measurement = input.measurement === undefined ? 'observed' : input.measurement;
  if (!measurements.some(value => value === measurement)) return { reason: 'invalid-format' };

  const quality: QualityFlag[] = [];
  if (series.origin === 'synthetic') quality.push('synthetic');
  if (series.origin === 'manual') quality.push('unverified');
  if (availableAtMs === null) quality.push('availability-unknown');
  if (measurement === 'estimated') quality.push('source-estimate');
  const metadata: ObservationMetadata = {
    seriesId: series.id, datasetId: series.datasetId, origin: series.origin, measurement: measurement as Measurement, availableAtMs,
    ingestedAtMs: nowMs, ingestionSequence: null, revision: { id: revision.id, order: revision.order }, finality, quality, lineage: [],
    source: { timeUnit: recorded ? 'seconds' : 'milliseconds',
      valueEncoding: recorded ? (percent ? 'percent-string' : 'decimal-string') : 'canonical' },
  };
  const instrument = series.subject.kind === 'instrument' ? registry.getInstrument(series.subject.id) : undefined;
  const base = { version: 1 as const, unit: series.unit, metadata };
  if (input.kind === 'candle') {
    const startMs = recorded ? secondsToUtcMs(input.startSeconds) : input.startMs;
    const endMs = recorded ? secondsToUtcMs(input.endSeconds) : input.endMs;
    if (!series.interval || typeof input.closed !== 'boolean' || !isTimestamp(startMs) || !isTimestamp(endMs)
      || !validCandleTime(startMs, endMs, input.closed, series, nowMs, availableAtMs, finality)) {
      return { reason: 'invalid-time' };
    }
    const fields = input.fields;
    if (recorded && (!Array.isArray(fields) || fields.length !== candleFields.length)) return { reason: 'invalid-format' };
    const values = Object.fromEntries(candleFields.map((field, index) => {
      const raw = recorded && Array.isArray(fields) ? fields[index] : input[field];
      const value = recorded
        ? (raw === null ? null : field === 'tradeCount' ? parseCount(raw) : parseDecimal(raw))
        : (raw === undefined && index >= 4 ? null : raw);
      return [field, value];
    })) as Record<keyof CandleValues, unknown>;
    if (!validCandleValues(values, metric, instrument)) return { reason: 'invalid-value' };
    return { observation: freeze({ ...base, ...values, kind: 'candle',
      startMs, endMs, interval: series.interval, closed: input.closed }) };
  }

  const atMs = recorded ? secondsToUtcMs(input.eventSeconds) : input.atMs;
  const periodStartMs = recorded
    ? (input.periodStartSeconds === undefined || input.periodStartSeconds === null ? null : secondsToUtcMs(input.periodStartSeconds))
    : (input.periodStartMs === undefined ? null : input.periodStartMs);
  if (!isTimestamp(atMs) || !validScalarTime(atMs, periodStartMs, metric, series, nowMs, availableAtMs)) {
    return { reason: 'invalid-time' };
  }
  const eventId = input.eventId === undefined ? null : input.eventId;
  if (eventId !== null && !isId(eventId)) return { reason: 'invalid-identity' };
  const value = recorded ? (count ? parseCount(input.value) : parseDecimal(input.value, percent ? 100 : 1)) : input.value;
  if (!validScalarValue(value, series, metric, instrument)) return { reason: 'invalid-value' };
  return { observation: freeze({ ...base, kind: 'scalar', atMs, value, eventId,
    time: periodStartMs === null ? { basis: 'event' } : { basis: 'period', startMs: periodStartMs as number } }) };
}
