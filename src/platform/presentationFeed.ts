import { BoundedCache } from '../data/boundedCache';
import { registerCoreMetrics } from '../data/metrics';
import { canonicalKey, FeedRegistry, freeze } from '../data/registry';
import { MemoryFeedRepository } from '../data/repository';
import type { QueryResult } from '../data/repository';
import { workspaceCandles, workspaceFixtureCutoffMs } from '../data/workspaceCandles';
import { createIndicatorEngine, maxIndicatorBars } from '../analysis/indicators/engine';
import type { IndicatorResult } from '../analysis/indicators/engine';
import { definitions } from '../analysis/indicators/definitions';
import type { Reason, Request } from '../analysis/indicators/definitions';
import type { ChartConfig, IndicatorId, IndicatorParameters, Overlay } from './chartConfig';
import { demoDurationMs, demoEndMs, demoQualitative, demoSeries, demoTimes, indicatorFixture } from './demo';
import type { DataMode } from './preferences';
import { indicatorRequest, overlayRequest } from './studySettings';

type Timeframe = ChartConfig['timeframe'];
export type DisplayPoint = Readonly<{ timeMs: number; open: number; high: number; low: number; close: number }>;
export type DisplaySample = Readonly<{ timeMs: number; value: number | null }>;
export type DisplayChannel = Readonly<{ name: string; values: readonly DisplaySample[] }>;
export type DisplayStudy = Readonly<{
  channels: readonly DisplayChannel[];
  kind: 'computed' | 'display-fixture' | null;
  result: IndicatorResult | null;
  reason: Reason | 'incompatible-chart' | 'fixture-unavailable' | 'empty-mode' | null;
}>;

type Reading = Readonly<{
  points: readonly DisplayPoint[];
  samples: readonly DisplaySample[];
  example: Readonly<{ value: string; description: string }> | null;
  source: 'normalized-synthetic' | 'display-fixture' | null;
  timeMs: number | null;
  availableAtMs: number | null;
  result: QueryResult | null;
}>;

const emptyReading: Reading = freeze({
  points: [], samples: [], example: null, source: null, timeMs: null, availableAtMs: null, result: null,
});
const emptyStudy: DisplayStudy = freeze({ channels: [], kind: null, result: null, reason: 'empty-mode' });
const unit = { kind: 'price', quoteAssetId: 'USD', per: 'base', denominatorId: 'BTC' } as const;
const datasetId = 'workspace-synthetic-coherent-v1';
const fixtureVersion = 'workspace-presentation-v2';
const visibleBars = 110;

function bitcoinPriceSource() {
  const registry = new FeedRegistry();
  registerCoreMetrics(registry);
  registry.addAsset({ id: 'BTC', type: 'crypto', code: 'BTC', name: 'Bitcoin' });
  registry.addAsset({ id: 'USD', type: 'currency', code: 'USD', name: 'US Dollar' });
  registry.addVenue({ id: 'workspace-synthetic', name: 'Local synthetic market' });
  const subject = registry.addInstrument({
    venueId: 'workspace-synthetic', market: 'spot', listingId: 'synthetic-BTC-USD', baseAssetId: 'BTC',
    quoteAssetId: 'USD', settlementAssetId: 'USD', contract: 'cash', expiryMs: null, strike: null,
    optionSide: null, priceBounds: 'positive',
  });
  registry.addDataset({
    id: datasetId, providerId: null, sourceId: 'workspace-price-history', termsRevision: 'original-v1', origin: 'synthetic',
    rights: { status: 'approved', allowed: ['acquire', 'retain', 'publicDisplay', 'derivedCalculation', 'derivedDistribution'],
      expiresAtMs: null },
  });
  const repository = new MemoryFeedRepository(registry, () => workspaceFixtureCutoffMs);
  const series = new Map<Timeframe, { id: string; fromMs: number; toMs: number }>();
  const queries = new BoundedCache<QueryResult>(18);

  return (timeframe: Timeframe, purpose: 'publicDisplay' | 'derivedCalculation'): QueryResult => {
    let range = series.get(timeframe);
    if (!range) {
      const durationMs = demoDurationMs(timeframe);
      const fixture = workspaceCandles(durationMs, maxIndicatorBars);
      const registered = registry.addSeries({
        datasetId, subject, metricId: 'ohlc', interval: { kind: 'utc', stage: fixture.stage, durationMs }, unit,
        method: fixture.method, methodVersion: 'v1', parameters: { maxHistory: maxIndicatorBars }, origin: 'synthetic',
      });
      const inputs = fixture.candles.map(candle => ({
        ...candle, version: 1, kind: 'candle', unit, closed: true, measurement: fixture.stage === 'aggregate' ? 'derived' : 'observed',
        availableAtMs: candle.endMs, finality: 'final', revision: { id: 'fixture-v1', order: 1 },
      }));
      const ingested = repository.ingest(registered.id, 'synthetic', inputs);
      if (ingested.rejected) throw new Error('invalid-synthetic-history');
      range = { id: registered.id, fromMs: inputs[0].startMs, toMs: inputs[inputs.length - 1].endMs };
      series.set(timeframe, range);
    }
    const { id, fromMs, toMs } = range;
    return queries.load(canonicalKey([id, purpose, fromMs, toMs, workspaceFixtureCutoffMs]),
      () => repository.query({ seriesId: id, fromMs, toMs, asOfMs: workspaceFixtureCutoffMs, purpose }));
  };
}

export function createPresentationFeed(capacity = 256) {
  const readings = new BoundedCache<Reading>(capacity);
  const projections = new BoundedCache<DisplayStudy>(Math.min(32, capacity));
  const calculator = createIndicatorEngine(Math.min(32, capacity));
  const computed = new WeakMap<IndicatorResult, DisplayStudy>();
  let price: ReturnType<typeof bitcoinPriceSource> | undefined;
  const queryPrice = (timeframe: Timeframe, purpose: 'publicDisplay' | 'derivedCalculation') =>
    (price ??= bitcoinPriceSource())(timeframe, purpose);

  function read(mode: DataMode, metricId: string, timeframe: Timeframe): Reading {
    if (mode !== 'demo') return emptyReading;
    return readings.load(canonicalKey([fixtureVersion, 'publicDisplay', mode, metricId, timeframe]), () => {
      if (metricId === 'price' || metricId === 'volume') {
        const result = queryPrice(timeframe, 'publicDisplay');
        const bars = result.observations.slice(-visibleBars).filter(bar => bar.kind === 'candle');
        const points = metricId === 'price' ? bars.map(({ startMs, open, high, low, close }) =>
          ({ timeMs: startMs, open, high, low, close })) : [];
        const samples = bars.map(bar => ({ timeMs: bar.startMs, value: metricId === 'price' ? bar.close : bar.baseVolume }));
        return freeze({
          points, samples, example: null, source: 'normalized-synthetic', timeMs: samples.at(-1)?.timeMs ?? null,
          availableAtMs: result.observations.at(-1)?.metadata.availableAtMs ?? null, result,
        });
      }
      const points = demoSeries(metricId, timeframe);
      const example = Object.hasOwn(demoQualitative, metricId) ? demoQualitative[metricId] : null;
      return points.length || example ? freeze({
        points, samples: points.map(point => ({ timeMs: point.timeMs, value: point.close })),
        example, source: 'display-fixture', timeMs: points.at(-1)?.timeMs ?? demoEndMs,
        availableAtMs: null, result: null,
      }) : emptyReading;
    });
  }

  function compute(timeframe: Timeframe, request: Request): DisplayStudy {
    const query = queryPrice(timeframe, 'derivedCalculation');
    const result = calculator.calculate(query, request, { purpose: 'publicDisplay', nowMs: workspaceFixtureCutoffMs });
    const previous = computed.get(result);
    if (previous) return previous;
    const first = query.observations.slice(-visibleBars)[0];
    const visibleFrom = first?.kind === 'candle' ? first.startMs : Infinity;
    const channels = definitions[request.id].channels.map(name => ({
      name,
      values: (result.channels[name] ?? []).filter(point => point.timeMs >= visibleFrom)
        .map(point => ({ timeMs: point.timeMs, value: point.value !== null && result.unit?.kind === 'ratio' ? point.value * 100 : point.value })),
    }));
    const hasValue = channels.some(channel => channel.values.some(point => point.value !== null));
    const display: DisplayStudy = freeze({ channels, kind: 'computed', result,
      reason: hasValue ? null : result.reason ?? 'insufficient-history' });
    computed.set(result, display);
    return display;
  }

  return {
    read,
    indicator(mode: DataMode, timeframe: Timeframe, id: IndicatorId, settings: IndicatorParameters,
      priceCompatible = true): DisplayStudy {
      if (mode !== 'demo') return emptyStudy;
      if (['Funding', 'Open interest', 'Spot CVD', 'Futures CVD'].includes(id)) {
        return projections.load(canonicalKey([fixtureVersion, 'fixture', mode, timeframe, id, settings.period, priceCompatible]), () => {
          const times = priceCompatible ? read('demo', 'price', timeframe).samples.map(point => point.timeMs) : demoTimes(timeframe);
          const channels = indicatorFixture(id, settings.period, times);
          return freeze({ channels, kind: 'display-fixture', result: null, reason: channels.length ? null : 'fixture-unavailable' });
        });
      }
      if (!priceCompatible) return { ...emptyStudy, reason: 'incompatible-chart' };
      const query = queryPrice(timeframe, 'derivedCalculation');
      const first = query.observations[0];
      const params = indicatorRequest(id, settings, first?.kind === 'candle' ? first.startMs : NaN);
      if (!params) return { ...emptyStudy, reason: 'fixture-unavailable' };
      return compute(timeframe, params);
    },
    overlay(mode: DataMode, timeframe: Timeframe, overlay: Overlay): DisplayStudy {
      if (mode !== 'demo') return emptyStudy;
      const params = overlayRequest(overlay);
      return compute(timeframe, params);
    },
  };
}

export const presentationFeed = createPresentationFeed();
