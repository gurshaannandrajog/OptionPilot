import { dayMs, minuteMs } from './contracts';
import type { Metric } from './contracts';
import type { FeedRegistry } from './registry';

const price = {
  units: ['price'], subjects: ['instrument'], sign: 'instrument',
  freshness: { basis: 'periodEnd', maxAgeMs: 5 * minuteMs },
} as const;

export const coreMetrics = [
  {
    ...price, id: 'ohlc', shape: 'candle', timeBasis: 'period',
    dependencies: {
      required: ['open', 'high', 'low', 'close'],
      optional: ['baseVolume', 'quoteVolume', 'takerBuyBaseVolume', 'tradeCount'],
    },
  },
  {
    ...price, id: 'mark-price', shape: 'scalar', timeBasis: 'event',
    instrumentMarkets: ['perpetual', 'future'],
    dependencies: { required: ['value'], optional: [] },
  },
  {
    ...price, id: 'index-price', shape: 'scalar', timeBasis: 'event',
    instrumentMarkets: ['perpetual', 'future'],
    dependencies: { required: ['value'], optional: [] },
  },
  {
    id: 'open-interest', shape: 'scalar', units: ['quantity'], subjects: ['instrument'],
    sign: 'nonnegative', timeBasis: 'event', instrumentMarkets: ['perpetual', 'future', 'option'],
    freshness: { basis: 'observation', maxAgeMs: 10 * minuteMs },
    dependencies: { required: ['value'], optional: [] },
  },
  {
    id: 'funding', shape: 'scalar', units: ['decimal'], decimalBasis: 'funding', subjects: ['instrument'],
    sign: 'signed', timeBasis: 'period', instrumentMarkets: ['perpetual'],
    freshness: { basis: 'availability', maxAgeMs: dayMs },
    dependencies: { required: ['value'], optional: [] },
  },
  {
    id: 'implied-volatility', shape: 'scalar', units: ['decimal'], decimalBasis: 'iv', subjects: ['instrument'],
    sign: 'nonnegative', timeBasis: 'event', instrumentMarkets: ['option'],
    freshness: null, dependencies: { required: ['value'], optional: [] },
  },
  {
    id: 'macro-index', shape: 'scalar', units: ['indexPoints'], subjects: ['macro'],
    sign: 'signed', timeBasis: 'period',
    freshness: { basis: 'availability', maxAgeMs: 35 * dayMs },
    dependencies: { required: ['value'], optional: [] },
  },
] satisfies readonly Metric[];

export function registerCoreMetrics(registry: FeedRegistry) {
  for (const metric of coreMetrics) registry.addMetric(metric);
}
