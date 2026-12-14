import { dayMs, minuteMs } from './contracts';
import type { Dataset, SeriesDescriptor } from './contracts';
import type { ManualInput } from './adapters';
import { FeedRegistry } from './registry';
import { registerCoreMetrics } from './metrics';

export const fixtureStartMs = Date.UTC(2025, 0, 6);
export const fixtureNowMs = fixtureStartMs + dayMs;
export const fundingDurationMs = 8 * 60 * minuteMs;

export function fixtureRegistry() {
  const registry = new FeedRegistry();
  registerCoreMetrics(registry);
  for (const [id, type, name] of [
    ['BTC', 'crypto', 'Bitcoin'], ['ETH', 'crypto', 'Ethereum'], ['SOL', 'crypto', 'Solana'],
    ['USD', 'currency', 'US Dollar'], ['USDT', 'crypto', 'Tether'], ['EQUITY', 'equity', 'Fixture Equity'],
  ] as const) registry.addAsset({ id, type, code: id, name });
  registry.addVenue({ id: 'fixture-market-a', name: 'Synthetic Market A' });
  registry.addVenue({ id: 'fixture-market-b', name: 'Synthetic Market B' });
  registry.addProvider({ id: 'fixture-recorder', name: 'Synthetic Format Recorder' });

  const listing = {
    venueId: 'fixture-market-a', listingId: 'BTC-USD', baseAssetId: 'BTC', quoteAssetId: 'USD',
    settlementAssetId: 'USD', expiryMs: null, strike: null, optionSide: null, priceBounds: 'positive',
  } as const;
  const spot = registry.addInstrument({ ...listing, market: 'spot', contract: 'cash' });
  const perpetual = registry.addInstrument({
    ...listing, market: 'perpetual', contract: 'linear', quoteAssetId: 'USDT', settlementAssetId: 'USDT',
  });
  registry.addSymbolMapping('fixture-recorder', 'v1', 'XBTUSD', spot.id);
  registry.addSymbolMapping('fixture-recorder', 'v1', 'XBTUSDT-P', perpetual.id);

  const syntheticRights = {
    status: 'approved', allowed: ['acquire', 'retain', 'internalResearch', 'publicDisplay', 'derivedCalculation'], expiresAtMs: null,
  } as const;
  const usdSource: Dataset = {
    id: 'synthetic-native', providerId: null, sourceId: 'financial-fixture', termsRevision: 'original-v1',
    origin: 'synthetic', rights: syntheticRights,
  };
  registry.addDataset(usdSource);
  const recordedSource = registry.addDataset({
    ...usdSource, id: 'synthetic-recorded', sourceId: 'recorded-financial-fixture', providerId: 'fixture-recorder',
  });
  const manualSource = registry.addDataset({
    ...usdSource, id: 'manual-fixture', sourceId: 'manual-fixture', origin: 'manual',
    rights: { status: 'approved', allowed: ['acquire', 'retain', 'internalResearch'], expiresAtMs: null },
  });

  const native = {
    datasetId: usdSource.id, subject: spot, metricId: 'ohlc',
    interval: { kind: 'utc', durationMs: minuteMs, stage: 'native' },
    unit: { kind: 'price', quoteAssetId: 'USD', per: 'base', denominatorId: 'BTC' },
    method: 'fixture-ohlc', methodVersion: 'v1', parameters: {}, origin: 'synthetic',
  } as const satisfies SeriesDescriptor;
  const candle = registry.addSeries(native);
  const recordedCandle = registry.addSeries({ ...native, datasetId: recordedSource.id });
  const manualCandle = registry.addSeries({ ...native, datasetId: manualSource.id, origin: 'manual' });
  const funding = registry.addSeries({
    ...native, datasetId: recordedSource.id, subject: perpetual, metricId: 'funding',
    interval: null, unit: { kind: 'decimal', basis: 'funding', durationMs: fundingDurationMs }, method: 'fixture-funding',
  });
  const openInterest = registry.addSeries({
    ...native, subject: perpetual, metricId: 'open-interest',
    interval: { kind: 'utc', durationMs: 5 * minuteMs, stage: 'native' },
    unit: { kind: 'quantity', basis: 'contracts', referenceId: perpetual.id }, method: 'fixture-oi',
  });
  return { registry, listing, spot, perpetual, candle, recordedCandle, manualCandle, funding, openInterest };
}

export function minuteCandles(count = 60) {
  return Array.from({ length: count }, (_, index) => {
    const open = 100 + index;
    const startMs = fixtureStartMs + index * minuteMs;
    const endMs = startMs + minuteMs;
    return {
      version: 1, kind: 'candle', unit: { kind: 'price', quoteAssetId: 'USD', per: 'base', denominatorId: 'BTC' },
      startMs, endMs, closed: true, availableAtMs: endMs, finality: 'final', revision: { id: 'r1', order: 1 },
      open, high: open + 2, low: open - 1, close: open + 1,
      // Four half-unit trades visit open, high, low and close. The first two are taker buys.
      baseVolume: 2, quoteVolume: 2 * open + 1, takerBuyBaseVolume: 1, tradeCount: 4,
    } as const satisfies ManualInput;
  });
}

export function recordedMinutes(count = 60) {
  return minuteCandles(count).map(candle => ({
    version: 'recorded-v1', kind: 'candle', unit: candle.unit, symbol: 'XBTUSD', mappingVersion: 'v1',
    startSeconds: candle.startMs / 1000, endSeconds: candle.endMs / 1000, closed: candle.closed,
    publishedSeconds: candle.availableAtMs / 1000, finality: candle.finality, revision: candle.revision,
    encoding: 'decimal', fields: [candle.open, candle.high, candle.low, candle.close, candle.baseVolume,
      candle.quoteVolume, candle.takerBuyBaseVolume, candle.tradeCount].map(String),
  }));
}

export function recordedFunding(unit: SeriesDescriptor['unit']) {
  return {
    version: 'recorded-v1', kind: 'scalar', unit, symbol: 'XBTUSDT-P', mappingVersion: 'v1', encoding: 'percent',
    eventSeconds: (fixtureStartMs + fundingDurationMs) / 1000, periodStartSeconds: fixtureStartMs / 1000,
    publishedSeconds: (fixtureStartMs + fundingDurationMs + minuteMs) / 1000,
    value: '0.01', finality: 'final', revision: { id: 'r1', order: 1 },
  } as const;
}
