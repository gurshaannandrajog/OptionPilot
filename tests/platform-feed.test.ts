// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { createPresentationFeed } from '../src/platform/presentationFeed';
import { MemoryFeedRepository } from '../src/data/repository';
import { defaultChart, makeIndicator, timeframes } from '../src/platform/chartConfig';
import { validChart } from '../src/platform/configuration';
import { dayMs, isUtcBoundary, minuteMs } from '../src/data/contracts';
import { demoDurationMs } from '../src/platform/demo';
import { workspaceCandles } from '../src/data/workspaceCandles';
import { indicatorRequest } from '../src/platform/studySettings';

describe('CDF-10 presentation feed', () => {
  it('shares a single repository read across identical chart and card requests', () => {
    const reads = vi.spyOn(MemoryFeedRepository.prototype, 'query');
    try {
      const feed = createPresentationFeed();
      const reading = feed.read('demo', 'price', '1h');
      for (let index = 0; index < 30; index++) expect(feed.read('demo', 'price', '1h')).toBe(reading);
      expect(reads).toHaveBeenCalledTimes(1);
      expect(reading).toMatchObject({
        source: 'normalized-synthetic', result: { source: { dataset: { origin: 'synthetic', providerId: null } },
          coverage: { eligibleCount: 152, truncated: false } },
      });
      expect(reading.points).toHaveLength(110);
      expect(Object.isFrozen(reading.points[0])).toBe(true);
    } finally {
      reads.mockRestore();
    }
  });

  it('aligns all price timeframes, preserves illustrative studies and isolates Empty mode', () => {
    const feed = createPresentationFeed();
    for (const frame of timeframes) {
      const price = feed.read('demo', 'price', frame);
      expect(price.points).toHaveLength(110);
      expect(price.timeMs).not.toBeNull();
      expect(isUtcBoundary(price.timeMs!, demoDurationMs(frame))).toBe(true);
      expect(feed.indicator('demo', frame, 'DMI', { period: 14 })).toMatchObject({ reason: null, kind: 'computed' });
      expect(feed.indicator('demo', frame, 'DMI', { period: 14 }).channels).toHaveLength(3);
      expect(feed.overlay('demo', frame, { id: 'Bollinger Bands', color: 'Blue', visible: true }).channels).toHaveLength(3);
      expect(feed.read('empty', 'price', frame)).toMatchObject({ source: null, points: [], timeMs: null });
      expect(feed.indicator('empty', frame, 'DMI', { period: 14 }).channels).toEqual([]);
      expect(feed.overlay('empty', frame, { id: 'SMA', color: 'Blue', visible: true }).channels).toEqual([]);
    }
    expect(feed.read('demo', 'price', '1W').result?.source?.series.method).toBe('independent-native-history');
    expect(feed.read('demo', 'oi', '1h').source).toBe('display-fixture');
    expect(feed.read('demo', 'news', '1h').example?.description).toContain('fictional');
    expect(feed.read('empty', 'news', '1h').example).toBeNull();
    expect(feed.indicator('demo', '1h', 'Funding', { period: 14 }).kind).toBe('display-fixture');
    expect(feed.indicator('demo', '1h', 'DMI', { period: 8 }, false).reason).toBe('incompatible-chart');
    expect(feed.read('demo', 'unknown', '1h').points).toEqual([]);
  });

  it('evicts an old projection within the cap without changing observations or study identity', () => {
    const feed = createPresentationFeed(1);
    const a = feed.read('demo', 'price', '5m');
    const firstStudy = feed.indicator('demo', '5m', 'RSI', { period: 7 });
    expect(feed.indicator('demo', '5m', 'RSI', { period: 7 })).toBe(firstStudy);
    expect(feed.indicator('demo', '5m', 'RSI', { period: 14 })).not.toEqual(firstStudy);
    expect(feed.indicator('demo', '5m', 'RSI', { period: 7 })).toEqual(firstStudy);
    feed.read('demo', 'price', '1h');
    const rebuilt = feed.read('demo', 'price', '5m');
    expect(rebuilt).not.toBe(a);
    expect(rebuilt).toEqual(a);
  });

  it('uses common minute rollups and the same eligible price and base volume histories for computed studies', () => {
    for (const duration of [3, 5, 15, 30, 60]) {
      const aggregate = workspaceCandles(duration * minuteMs, 1).candles[0];
      const parts = workspaceCandles(minuteMs, duration).candles;
      expect(aggregate.open).toBe(parts[0].open);
      expect(aggregate.close).toBe(parts.at(-1)?.close);
      expect(aggregate.high).toBe(Math.max(...parts.map(value => value.high)));
      expect(aggregate.low).toBe(Math.min(...parts.map(value => value.low)));
      expect(aggregate.baseVolume).toBeCloseTo(parts.reduce((sum, value) => sum + value.baseVolume!, 0));
      expect(aggregate.tradeCount).toBe(duration * 4);
    }
    const feed = createPresentationFeed();
    for (const frame of timeframes) {
      const prices = feed.read('demo', 'price', frame);
      const volumes = feed.read('demo', 'volume', frame);
      expect(volumes.points).toEqual([]);
      expect(volumes.result).toBe(prices.result);
      expect(feed.indicator('demo', frame, 'Volume', { period: 492 }).channels[0].values).toEqual(volumes.samples);
      const length = 20;
      const sma = feed.overlay('demo', frame, { id: 'SMA', visible: true, color: 'Amber', period: length });
      expect(sma.channels[0].values.at(-1)?.value).toBeCloseTo(prices.points.slice(-length)
        .reduce((sum, bar) => sum + bar.close, 0) / length);
      expect(sma.result?.input?.source.series.id).toBe(prices.result?.source?.series.id);
      const vwap = feed.overlay('demo', frame, { id: 'VWAP', visible: true, color: 'Blue' });
      expect(vwap.reason).toBe(demoDurationMs(frame) < dayMs ? null : 'unsupported-interval');
      for (const id of ['RSI', 'MACD', 'DMI', 'ATR', 'Stochastic RSI', 'OBV'] as const) {
        expect(feed.indicator('demo', frame, id, makeIndicator(id)).reason).toBeNull();
      }
    }
  });

  it('shares derived work across consumers with independent visual settings and preserves optional parameters', () => {
    const reads = vi.spyOn(MemoryFeedRepository.prototype, 'query');
    try {
      const feed = createPresentationFeed();
      const settings = { ...makeIndicator('MACD'), slow: 31, signal: 11 };
      const first = feed.indicator('demo', '1h', 'MACD', settings);
      for (let index = 0; index < 30; index++) {
        const second = { ...settings, color: 'Amber', height: 'large', visible: index % 2 === 0 } as const;
        expect(feed.indicator('demo', '1h', 'MACD', second)).toBe(first);
      }
      expect(reads).toHaveBeenCalledTimes(1);
      expect(feed.indicator('demo', '1h', 'MACD', { ...settings, signal: 4 })).not.toBe(first);
      expect(reads).toHaveBeenCalledTimes(1);
      expect(feed.indicator('demo', '1h', 'MACD', { ...settings, slow: 2 }).reason).toBe('invalid-parameters');
      const legacy = defaultChart('indicator:macd', '1h');
      expect(validChart(legacy)).toBe(true);
      expect(indicatorRequest('MACD', legacy.study!, 0)).toEqual({ id: 'MACD', fast: 12, slow: 26, signal: 9 });
      const newConfig = JSON.parse(JSON.stringify({ ...legacy, study: settings,
        overlays: [{ id: 'Bollinger Bands', visible: true, color: 'Blue', period: 22, multiplier: 2.5 }] }));
      expect(validChart(newConfig)).toBe(true);
      expect(newConfig.study.signal).toBe(11);
      expect(newConfig.overlays[0].multiplier).toBe(2.5);
    } finally {
      reads.mockRestore();
    }
  });
});
