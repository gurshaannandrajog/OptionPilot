import { isTimestamp, isUtcBoundary } from './contracts';
import type { CandleValues, Finality, Instrument, Measurement, Metric, Series } from './contracts';
import { isFiniteNumber, isId, isRecord } from './registry';

export const candleFields = ['open', 'high', 'low', 'close', 'baseVolume', 'quoteVolume', 'takerBuyBaseVolume', 'tradeCount'] as const;
export const finalities = ['preliminary', 'final', 'revised'] as const satisfies readonly Finality[];
export const measurements = ['observed', 'derived', 'estimated'] as const satisfies readonly Measurement[];

export function isRevision(value: unknown): value is { id: string; order: number | null } {
  return isRecord(value) && isId(value.id)
    && (value.order === null || (typeof value.order === 'number' && Number.isSafeInteger(value.order) && value.order >= 0));
}

function validValue(value: unknown, metric: Metric, instrument: Instrument | undefined): value is number {
  if (!isFiniteNumber(value)) return false;
  const bounds = metric.sign === 'instrument' ? instrument?.priceBounds : metric.sign;
  switch (bounds) {
    case 'positive': return value > 0;
    case 'nonnegative': return value >= 0;
    case 'signed': return true;
    default: return false;
  }
}

export function validScalarValue(value: unknown, series: Series, metric: Metric, instrument?: Instrument): value is number {
  return validValue(value, metric, instrument)
    && (series.unit.kind !== 'count' || (Number.isSafeInteger(value) && value >= 0));
}

export function validCandleValues(values: Record<keyof CandleValues, unknown>, metric: Metric,
  instrument?: Instrument): values is CandleValues {
  const { open, high, low, close, baseVolume, quoteVolume, takerBuyBaseVolume, tradeCount } = values;
  return [open, high, low, close].every(value => validValue(value, metric, instrument))
    && typeof open === 'number' && typeof high === 'number' && typeof low === 'number' && typeof close === 'number'
    && high >= Math.max(open, low, close) && low <= Math.min(open, high, close)
    && [baseVolume, quoteVolume, takerBuyBaseVolume].every(value =>
      value === null || (isFiniteNumber(value) && value >= 0))
    && (tradeCount === null || (typeof tradeCount === 'number' && Number.isSafeInteger(tradeCount) && tradeCount >= 0))
    && (typeof takerBuyBaseVolume !== 'number' || typeof baseVolume !== 'number' || takerBuyBaseVolume <= baseVolume);
}

export function validCandleTime(startMs: unknown, endMs: unknown, closed: unknown, series: Series,
  nowMs: number, availableAtMs: number | null, finality: Finality): boolean {
  const interval = series.interval;
  if (!interval || interval.kind !== 'utc' || !isTimestamp(startMs) || !isTimestamp(endMs)
    || !isUtcBoundary(startMs, interval.durationMs) || endMs - startMs !== interval.durationMs
    || typeof closed !== 'boolean' || startMs > nowMs) return false;
  if (closed) return endMs <= nowMs && (availableAtMs === null || availableAtMs >= endMs);
  return finality === 'preliminary'
    && (availableAtMs === null || (availableAtMs >= startMs && availableAtMs < endMs));
}

export function validScalarTime(atMs: unknown, periodStartMs: unknown, metric: Metric,
  series: Series, nowMs: number, availableAtMs: number | null): boolean {
  if (!isTimestamp(atMs) || atMs > nowMs || (availableAtMs !== null && availableAtMs < atMs)) return false;
  if (series.interval?.kind === 'utc' && !isUtcBoundary(atMs, series.interval.durationMs)) return false;
  if (metric.timeBasis === 'event') return periodStartMs === null;
  if (!isTimestamp(periodStartMs) || periodStartMs >= atMs) return false;
  if (series.interval?.kind === 'utc' && atMs - periodStartMs !== series.interval.durationMs) return false;
  return series.unit.kind !== 'decimal' || series.unit.basis !== 'funding'
    || atMs - periodStartMs === series.unit.durationMs;
}
