// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { rollupUtcCandles } from '../src/data/aggregation';
import { alignObservation } from '../src/data/alignment';
import { minuteMs } from '../src/data/contracts';
import type { Candle } from '../src/data/contracts';
import { fixtureNowMs, fixtureRegistry, fixtureStartMs, minuteCandles, recordedMinutes } from '../src/data/fixtures';
import { MemoryFeedRepository } from '../src/data/repository';
import type { QueryPort } from '../src/data/repository';

describe('CDF-09 coherent UTC candle rollups', () => {
  it.each([[5, 100, 106, 99, 105, 10, 1025, 5, 20],
    [15, 100, 116, 99, 115, 30, 3225, 15, 60],
    [60, 100, 161, 99, 160, 120, 15600, 60, 240],
  ])('rolls up one-minute candles to %d minutes', async (n, open, high, low, close, baseVolume, quoteVolume,
    takerBuyBaseVolume, tradeCount) => {
    const { registry, candle, recordedCandle } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
    expect(repo.ingest(candle.id, 'synthetic', minuteCandles().reverse()).accepted).toBe(60);
    expect(repo.ingest(recordedCandle.id, 'recorded', recordedMinutes()).accepted).toBe(60);
    for (const source of [candle, recordedCandle]) {
      const endMs = fixtureStartMs + n * minuteMs;
      const result = await rollupUtcCandles(repo, { seriesId: source.id, startMs: fixtureStartMs, durationMs: n * minuteMs, asOfMs: endMs });
      expect(result).toMatchObject({
        status: 'available', completeness: 'complete', values: { open, high, low, close, baseVolume, quoteVolume,
          takerBuyBaseVolume, tradeCount }, startMs: fixtureStartMs, endMs, availableAtMs: endMs,
        source: { dataset: { id: source.datasetId, origin: 'synthetic' } }, methodVersion: 1, measurement: 'derived',
        interval: { kind: 'utc', stage: 'aggregate', durationMs: n * minuteMs },
      });
      if (result.status !== 'available') throw Error('expected a rollup');
      expect(result.lineage).toHaveLength(n);
      expect(result.lineage.at(-1)).toMatchObject({ seriesId: source.id, atMs: endMs - minuteMs, revisionId: 'r1' });
    }
  });

  it('propagates missing optional fields while preserving real zeros and unknown availability', async () => {
    const { registry, candle } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
    const rows = minuteCandles(5).map((row, index) => ({
      ...row, quoteVolume: index === 1 ? null : 0, baseVolume: 0, takerBuyBaseVolume: 0, tradeCount: 0,
      availableAtMs: index === 1 ? null : row.availableAtMs,
    }));
    repo.ingest(candle.id, 'synthetic', rows);
    const request = { seriesId: candle.id, startMs: fixtureStartMs, durationMs: 5 * minuteMs };
    expect(await rollupUtcCandles(repo, request)).toMatchObject({
      status: 'available', availableAtMs: null,
      values: { quoteVolume: null, baseVolume: 0, takerBuyBaseVolume: 0, tradeCount: 0 },
    });
    expect(await rollupUtcCandles(repo, { ...request, asOfMs: fixtureStartMs + 5 * minuteMs }))
      .toMatchObject({ status: 'missing', completeness: 'partial', reason: 'missing-constituents' });
  });

  it('does not bridge open or missing minutes or a historical close cutoff', async () => {
    const { registry, candle } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
    const rows = minuteCandles(5);
    const open = { ...rows[4], closed: false, finality: 'preliminary', availableAtMs: rows[4].startMs };
    const request = { seriesId: candle.id, startMs: fixtureStartMs, durationMs: 5 * minuteMs };
    expect(repo.ingest(candle.id, 'synthetic', [...rows.slice(0, 3), open]).accepted).toBe(4);
    expect(await rollupUtcCandles(repo, request)).toMatchObject({
      status: 'missing', completeness: 'partial', coverage: { eligibleCount: 3 },
    });
    expect(repo.ingest(candle.id, 'synthetic', [rows[3], { ...rows[4], revision: { id: 'r2', order: 2 } }]).accepted).toBe(2);
    expect(await rollupUtcCandles(repo, { ...request, asOfMs: fixtureStartMs + 5 * minuteMs - 1 }))
      .toMatchObject({ status: 'missing', completeness: 'partial' });
    expect(await rollupUtcCandles(repo, { ...request, asOfMs: fixtureStartMs + 5 * minuteMs }))
      .toMatchObject({ status: 'available' });
    const exact = { seriesId: candle.id, purpose: 'internalResearch', match: 'exact', durationMs: minuteMs,
      targetMs: fixtureStartMs } as const;
    expect(await alignObservation(repo, exact)).toMatchObject({ status: 'missing' });
    expect(await alignObservation(repo, { ...exact, asOfMs: fixtureStartMs + minuteMs }))
      .toMatchObject({ status: 'available', observation: { startMs: fixtureStartMs, closed: true } });
  });

  it('rejects unsupported rollups, wrong anchors, mixed constituents and inadequate rights', async () => {
    const { registry, candle, manualCandle } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
    repo.ingest(candle.id, 'synthetic', minuteCandles(5));
    const request = { seriesId: candle.id, startMs: fixtureStartMs, durationMs: 5 * minuteMs };
    expect(await rollupUtcCandles(repo, { ...request, durationMs: minuteMs })).toMatchObject({ status: 'unsupported' });
    expect(await rollupUtcCandles(repo, { ...request, startMs: fixtureStartMs + minuteMs })).toMatchObject({ status: 'invalid' });
    expect(await rollupUtcCandles(repo, { ...request, seriesId: manualCandle.id }))
      .toMatchObject({ status: 'unsupported', reason: 'permission-denied' });
    const otherInterval = registry.addSeries({ ...candle, interval: { kind: 'utc', stage: 'native', durationMs: 5 * minuteMs } });
    expect(await rollupUtcCandles(repo, { ...request, seriesId: otherInterval.id }))
      .toMatchObject({ status: 'unsupported', reason: 'incompatible-source-interval' });
    for (const change of [
      { unit: { kind: 'price', quoteAssetId: 'USDT', per: 'base', denominatorId: 'BTC' } } as const,
      { metadata: { ...((repo.query({ ...request, fromMs: fixtureStartMs, toMs: fixtureStartMs + minuteMs,
        purpose: 'derivedCalculation' }).observations[0]) as Candle).metadata, seriesId: 'other-venue-series' } },
    ]) {
      const mixed: QueryPort = {
        latest: query => repo.latest(query),
        query: query => {
          const result = repo.query(query);
          return { ...result, observations: [{ ...result.observations[0], ...change }, ...result.observations.slice(1)] };
        },
      };
      expect(await rollupUtcCandles(mixed, request)).toMatchObject({ status: 'unsupported', reason: 'incompatible-constituent' });
    }
  });

  it('detects aggregate overflow and query truncation', async () => {
    const { registry, candle } = fixtureRegistry();
    const rows = minuteCandles(5);
    const request = { seriesId: candle.id, startMs: fixtureStartMs, durationMs: 5 * minuteMs };
    for (const values of [{ baseVolume: Number.MAX_VALUE }, { tradeCount: Number.MAX_SAFE_INTEGER }]) {
      const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
      expect(repo.ingest(candle.id, 'synthetic', rows.map(row => ({ ...row, ...values }))).accepted).toBe(5);
      expect(await rollupUtcCandles(repo, request)).toMatchObject({ status: 'invalid', reason: 'aggregate-overflow' });
    }
    const capped = new MemoryFeedRepository(registry, () => fixtureNowMs, 10, 3);
    capped.ingest(candle.id, 'synthetic', rows);
    expect(await rollupUtcCandles(capped, request)).toMatchObject({ status: 'missing', completeness: 'partial', reason: 'truncated' });
  });
});
