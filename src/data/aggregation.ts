import { isTimestamp, isUtcBoundary, minuteMs } from './contracts';
import type { Candle, CandleValues, Interval, ObservationReference, Unit } from './contracts';
import { freeze, matchesFields } from './registry';
import type { Query, QueryPort, QueryResult } from './repository';

const rollupDurations = [5 * minuteMs, 15 * minuteMs, 60 * minuteMs];
type RollupRequest = Pick<Query, 'seriesId' | 'asOfMs' | 'signal'> & {
  readonly startMs: number;
  readonly durationMs: number;
};

export type Rollup =
  | { readonly status: 'available'; readonly completeness: 'complete'; readonly values: CandleValues;
      readonly startMs: number; readonly endMs: number; readonly source: NonNullable<QueryResult['source']>;
      readonly interval: Extract<Interval, { kind: 'utc' }>; readonly unit: Unit;
      readonly method: 'utc-ohlcv'; readonly methodVersion: 1; readonly measurement: 'derived';
      readonly availableAtMs: number | null; readonly lineage: readonly ObservationReference[] }
  | { readonly status: 'missing' | 'unsupported' | 'invalid'; readonly completeness: 'partial' | 'unknown';
      readonly reason: string; readonly coverage?: QueryResult['coverage'] };

function sumOptional(candles: readonly CandleValues[], field: 'baseVolume' | 'quoteVolume' | 'takerBuyBaseVolume' | 'tradeCount') {
  let sum = 0;
  for (const candle of candles) {
    const value = candle[field];
    if (value === null) return null;
    sum += value;
  }
  return sum;
}

/** Combine already eligible, contiguous candles from one compatible UTC series. */
export function combineCandleValues(candles: readonly CandleValues[]): CandleValues | null {
  if (!candles.length) return null;
  const values = {
    open: candles[0].open,
    high: Math.max(...candles.map(candle => candle.high)),
    low: Math.min(...candles.map(candle => candle.low)),
    close: candles[candles.length - 1].close,
    baseVolume: sumOptional(candles, 'baseVolume'),
    quoteVolume: sumOptional(candles, 'quoteVolume'),
    takerBuyBaseVolume: sumOptional(candles, 'takerBuyBaseVolume'),
    tradeCount: sumOptional(candles, 'tradeCount'),
  };
  if ([values.baseVolume, values.quoteVolume, values.takerBuyBaseVolume].some(value => value !== null && !Number.isFinite(value))
    || (values.tradeCount !== null && !Number.isSafeInteger(values.tradeCount))) return null;
  return values;
}

export async function rollupUtcCandles(port: QueryPort, request: RollupRequest): Promise<Rollup> {
  const { durationMs, startMs, seriesId, asOfMs, signal } = request;
  const endMs = startMs + durationMs;
  if (!rollupDurations.includes(durationMs)) return { status: 'unsupported', completeness: 'unknown', reason: 'unsupported-rollup' };
  if (!isTimestamp(startMs) || !isTimestamp(endMs) || !isUtcBoundary(startMs, durationMs)) {
    return { status: 'invalid', completeness: 'unknown', reason: 'invalid-rollup-range' };
  }
  const reading = await port.query({ seriesId, purpose: 'derivedCalculation', fromMs: startMs, toMs: endMs, asOfMs, signal });
  const { source, coverage } = reading;
  if (reading.status === 'invalid' || reading.status === 'unsupported' || !source) {
    return { status: reading.status === 'invalid' ? 'invalid' : 'unsupported', completeness: 'unknown', reason: reading.reasons[0] };
  }
  const interval = source.series.interval;
  if (interval?.kind !== 'utc' || interval.stage !== 'native' || interval.durationMs !== minuteMs
    || source.series.unit.kind !== 'price' || source.metric.shape !== 'candle') {
    return { status: 'unsupported', completeness: 'unknown', reason: 'incompatible-source-interval' };
  }
  const candles = reading.observations.filter((item): item is Candle => item.kind === 'candle' && item.closed);
  if (source.series.id !== seriesId || reading.observations.some(item =>
    item.kind !== 'candle' || item.metadata.seriesId !== seriesId || item.metadata.datasetId !== source.dataset.id
      || item.metadata.origin !== source.dataset.origin || !matchesFields(item.unit, source.series.unit)
      || !matchesFields(item.interval, interval))) {
    return { status: 'unsupported', completeness: 'unknown', reason: 'incompatible-constituent' };
  }
  if (coverage.truncated || candles.length !== durationMs / minuteMs
    || candles.some((item, index) => item.startMs !== startMs + index * minuteMs || item.endMs !== item.startMs + minuteMs)) {
    return { status: 'missing', completeness: 'partial', reason: coverage.truncated ? 'truncated' : 'missing-constituents', coverage };
  }

  const values = combineCandleValues(candles);
  if (!values) {
    return { status: 'invalid', completeness: 'unknown', reason: 'aggregate-overflow', coverage };
  }

  let availableAtMs: number | null = candles[0].metadata.availableAtMs;
  const lineage = candles.map(candle => {
    const available = candle.metadata.availableAtMs;
    availableAtMs = availableAtMs === null || available === null ? null : Math.max(availableAtMs, available);
    return { seriesId, atMs: candle.startMs, eventId: null, revisionId: candle.metadata.revision.id };
  });
  return freeze({
    status: 'available', completeness: 'complete', values, startMs, endMs, source,
    interval: { kind: 'utc', stage: 'aggregate', durationMs }, unit: source.series.unit,
    method: 'utc-ohlcv', methodVersion: 1, measurement: 'derived', availableAtMs, lineage,
  } as const);
}
