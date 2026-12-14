// @vitest-environment node
import { describe, expect, it } from 'vitest';
import reference from '../docs/analysis-engine/technical-indicators-reference-v0.1.json';
import { calculateIndicator, createIndicatorEngine } from '../src/analysis/indicators/engine';
import type { Request } from '../src/analysis/indicators/definitions';
import { dayMs, minuteMs } from '../src/data/contracts';
import type { Candle } from '../src/data/contracts';
import { fixtureRegistry } from '../src/data/fixtures';
import { MemoryFeedRepository } from '../src/data/repository';

const start = reference.startTimeMs;
const nowMs = start + 3 * dayMs;
const access = { purpose: 'derivedCalculation', nowMs } as const;
const at = (index: number) => start + index * minuteMs;
const rows = reference.bars.map(([open, high, low, close, baseVolume], index) => ({
  open, high, low, close, baseVolume, startMs: at(index), endMs: at(index + 1),
  availableAtMs: at(index + 1), version: 1, kind: 'candle', closed: true,
  finality: 'final', revision: { id: 'r1', order: 1 },
}));

function read(inputs: readonly unknown[] = rows, fromMs = start, toMs = at(8), asOfMs = nowMs, limit?: number) {
  const { registry, candle } = fixtureRegistry();
  const repo = new MemoryFeedRepository(registry, () => nowMs);
  const tagged = inputs.map(input => ({ ...(input as object), unit: candle.unit }));
  expect(repo.ingest(candle.id, 'synthetic', tagged).rejected).toBe(0);
  const request = { seriesId: candle.id, fromMs, toMs, asOfMs, purpose: 'derivedCalculation' as const, limit };
  return { repo, request, query: repo.query(request), candle };
}

const tests = [
  [{ id: 'SMA', period: 3 }, { SMA: 'sma3' }],
  [{ id: 'EMA', period: 3 }, { EMA: 'ema3' }],
  [{ id: 'RSI', period: 3 }, { RSI: 'rsi3_points' }],
  [{ id: 'MACD', fast: 2, slow: 3, signal: 2 }, { MACD: 'macd_2_3', Signal: 'macd_signal2', Histogram: 'macd_histogram' }],
  [{ id: 'ATR', period: 3 }, { ATR: 'atr3', TR: 'true_range' }],
  [{ id: 'DMI', period: 3 }, { '+DI': 'plus_di3_points', '−DI': 'minus_di3_points', DX: 'dx3_points', ADX: 'adx3_points' }],
  [{ id: 'Bollinger Bands', period: 3, multiplier: 2 }, { Middle: 'bb3_middle', Upper: 'bb3_upper2', Lower: 'bb3_lower2' }],
  [{ id: 'Stochastic RSI', rsi: 3, stochastic: 3, k: 2, d: 2 }, { Raw: 'stoch_rsi_3_3_points', '%K': 'stoch_k2_points', '%D': 'stoch_d2_points' }],
  [{ id: 'Volume' }, { Volume: 'volume' }],
  [{ id: 'OBV', anchorMs: start }, { OBV: 'obv_anchor0' }],
  [{ id: 'VWAP' }, { VWAP: 'vwap_utc_hlc3' }],
] as const satisfies readonly (readonly [Request, Record<string, keyof typeof reference.expected>])[];

describe('IND-01–08 approved independent reference', () => {
  it.each(tests)('matches all supplied points for %j', (request, channels) => {
    const { query } = read();
    const result = calculateIndicator(query, request, access);
    expect(result.status).toBe('available');
    expect(result.methodVersion).toBe('OP-AES-TI-v0.1');
    expect(result.input).toMatchObject({ seedStartMs: start, asOfMs: nowMs, quality: ['synthetic'] });
    expect(result.input?.lineage).toHaveLength(8);
    for (const [channel, vector] of Object.entries(channels)) {
      const expected = reference.expected[vector as keyof typeof reference.expected];
      expect(result.channels[channel]).toHaveLength(expected.length);
      expected.forEach((point, index) => {
        const actual = result.channels[channel][index];
        expect(actual.timeMs).toBe(at(index));
        if (point === null) expect(actual.value).toBeNull();
        else {
          const target = vector.endsWith('_points') ? point / 100 : point;
          expect(actual.value).not.toBeNull();
          expect(Math.abs(actual.value! - target)).toBeLessThanOrEqual(1e-9 + 1e-9 * Math.abs(target));
          expect(actual.availableAtMs).toBe(at(index + 1));
        }
      });
    }
    expect(Object.isFrozen(query.observations)).toBe(true);
    expect(Object.isFrozen(result.channels)).toBe(true);
  });

  it('warms up default settings at the approved indices and retains price-only results without volume', () => {
    const input = Array.from({ length: 65 }, (_, index) => {
      const close = 100 + index + Math.sin(index) * 2;
      return { ...rows[index % 8], startMs: at(index), endMs: at(index + 1), availableAtMs: at(index + 1),
        open: close, high: close + 1, low: close - 1, close, baseVolume: null };
    });
    const { query } = read(input, start, at(65));
    const defaults: [Request, string, number][] = [
      [{ id: 'SMA', period: 20 }, 'SMA', 19], [{ id: 'EMA', period: 20 }, 'EMA', 19],
      [{ id: 'RSI', period: 14 }, 'RSI', 14], [{ id: 'MACD', fast: 12, slow: 26, signal: 9 }, 'Histogram', 33],
      [{ id: 'ATR', period: 14 }, 'ATR', 14], [{ id: 'DMI', period: 14 }, 'ADX', 27],
      [{ id: 'Bollinger Bands', period: 20, multiplier: 2 }, 'Upper', 19],
      [{ id: 'Stochastic RSI', rsi: 14, stochastic: 14, k: 3, d: 3 }, '%D', 31],
    ];
    for (const [request, name, index] of defaults) {
      const channel = calculateIndicator(query, request, access).channels[name];
      expect(channel.findIndex(point => point.value !== null)).toBe(index);
    }
    expect(calculateIndicator(query, { id: 'Volume' }, access)).toMatchObject({ status: 'missing', reason: 'missing-input' });
  });

  it('gives flat RSI a neutral ratio, flat DMI zero, and resets Stoch smoothing at zero range', () => {
    const flat = rows.map(row => ({ ...row, open: 100, high: 100, low: 100, close: 100 }));
    const { query } = read(flat);
    expect(calculateIndicator(query, { id: 'RSI', period: 2 }, access).channels.RSI.at(-1)?.value).toBe(0.5);
    const dmi = calculateIndicator(query, { id: 'DMI', period: 2 }, access);
    expect(['+DI', '−DI', 'ADX'].map(key => dmi.channels[key].at(-1)?.value)).toEqual([0, 0, 0]);
    const flatStoch = calculateIndicator(query, { id: 'Stochastic RSI', rsi: 2, stochastic: 2, k: 2, d: 2 }, access);
    expect(flatStoch.channels.Raw.at(-1)).toMatchObject({ value: null, reason: 'zero-denominator' });
    expect(flatStoch.channels['%D'].at(-1)?.value).toBeNull();
    const pattern = [100, 102, 100, 103, 101, 104, 106, 108, 108, 108, 106, 109, 107, 110];
    const reset = read(pattern.map((close, i) => ({ ...rows[i % 8], open: close, high: close, low: close, close,
      startMs: at(i), endMs: at(i + 1), availableAtMs: at(i + 1) })), start, at(14));
    const stoch = calculateIndicator(reset.query, { id: 'Stochastic RSI', rsi: 2, stochastic: 2, k: 2, d: 2 }, access);
    expect(stoch.channels['%D'][6].value).not.toBeNull();
    expect(stoch.channels.Raw[8].reason).toBe('zero-denominator');
    expect(stoch.channels['%D'][10].value).toBeNull();
    expect(stoch.channels['%D'].at(-1)?.value).not.toBeNull();
  });

  it('uses zero or one on strictly monotone RSI and exclusive directional movement on ties and declines', () => {
    for (const direction of [-1, 1]) {
      const { query } = read(rows.map((row, i) => {
        const close = 100 + direction * 2 * i;
        return { ...row, open: close, close, high: close + 1, low: close - 1 };
      }));
      expect(calculateIndicator(query, { id: 'RSI', period: 3 }, access).channels.RSI[3].value).toBe(direction === 1 ? 1 : 0);
      const dmi = calculateIndicator(query, { id: 'DMI', period: 2 }, access);
      expect(dmi.channels[direction === 1 ? '+DI' : '−DI'][2].value).toBeCloseTo(2 / 3);
    }
    const { query } = read(rows.map((row, i) => ({ ...row, open: 100, close: 100, high: 100 + i, low: 100 - i })));
    const tie = calculateIndicator(query, { id: 'DMI', period: 2 }, access);
    expect([tie.channels['+DI'][2].value, tie.channels['−DI'][2].value]).toEqual([0, 0]);
  });

  it('keeps small population variance around a large offset and rejects nonfinite intermediates', () => {
    const baseline = 1e12;
    const { query } = read(rows.slice(0, 3).map((row, i) => {
      const close = baseline + (i - 1) * 0.125;
      return { ...row, open: close, close, high: close, low: close };
    }), start, at(3));
    const bands = calculateIndicator(query, { id: 'Bollinger Bands', period: 3, multiplier: 2 }, access);
    expect(bands.channels.Middle[2].value).toBe(baseline);
    expect(bands.channels.Upper[2].value).toBe(baseline + 2 * Math.sqrt(2 * 0.125 ** 2 / 3));
    const overflow = read(rows.map(row => ({ ...row, high: Number.MAX_VALUE, baseVolume: 10 })));
    expect(calculateIndicator(overflow.query, { id: 'VWAP' }, access).channels.VWAP[0]).toMatchObject({
      value: null, reason: 'nonfinite',
    });
  });

  it('resets recursive calculations on a missing timestamp and preserves anchored gaps', () => {
    const { query } = read(rows.filter((_, i) => i !== 3));
    const ema = calculateIndicator(query, { id: 'EMA', period: 3 }, access);
    expect(ema.channels.EMA[3]).toMatchObject({ timeMs: at(3), value: null, reason: 'gap' });
    expect(ema.channels.EMA[4]).toMatchObject({ segmentStartMs: at(4), value: null });
    expect(ema.channels.EMA[6].value).toBe(14);
    expect(calculateIndicator(query, { id: 'OBV', anchorMs: start }, access).channels.OBV[6].value).toBeNull();
    expect(calculateIndicator(query, { id: 'VWAP' }, access).channels.VWAP[6].reason).toBe('incomplete-anchor');
  });

  it('resets VWAP exactly at midnight and distinguishes missing and zero volume', () => {
    const starts = [start - minuteMs, start, at(1), at(2), at(3), start + dayMs];
    const { query } = read(starts.map((startMs, i) => ({ ...rows[i], startMs, endMs: startMs + minuteMs,
      availableAtMs: startMs + minuteMs, baseVolume: [1, 0, 2, null, 1, 1][i] })), start - minuteMs, start + 2 * dayMs);
    const vwap = calculateIndicator(query, { id: 'VWAP' }, access).channels.VWAP;
    expect(vwap[0].reason).toBe('incomplete-anchor');
    expect(vwap[1].reason).toBe('zero-denominator');
    expect(vwap[2].value).toBeCloseTo(34 / 3);
    expect(vwap[3].reason).toBe('missing-input');
    expect(vwap[4].reason).toBe('incomplete-anchor');
    expect(vwap.at(-1)?.value).toBeCloseTo(44 / 3);
  });

  it('rejects truncated, mixed, preliminary, duplicate and unauthorized input, and excludes future corrections', () => {
    const { repo, candle, request, query } = read();
    const calculation = { id: 'EMA', period: 3 } as const;
    expect(calculateIndicator(repo.query({ ...request, limit: 3 }), calculation, access).reason).toBe('truncated-input');
    expect(calculateIndicator(query, calculation, { ...access, purpose: 'publicDisplay' }).reason).toBe('permission-denied');
    const observations = query.observations as readonly Candle[];
    const [first, second] = observations;
    for (const invalid of [[first, first], [first, { ...second, unit: { ...second.unit, quoteAssetId: 'USDT' } }],
      [first, { ...second, metadata: { ...second.metadata, finality: 'preliminary' } }],
      [first, { ...second, metadata: { ...second.metadata, availableAtMs: null } }]]) {
      const mixed = { ...query, observations: invalid as Candle[], coverage: { ...query.coverage, eligibleCount: invalid.length } };
      expect(calculateIndicator(mixed, calculation, access).reason).toBe('ineligible-input');
    }
    expect(repo.ingest(candle.id, 'synthetic', [{ ...rows[2], close: 12, unit: candle.unit,
      availableAtMs: at(9), revision: { id: 'r2', order: 2 }, finality: 'revised' }]).accepted).toBe(1);
    const before = calculateIndicator(repo.query({ ...request, asOfMs: at(8) }), calculation, access);
    const after = calculateIndicator(repo.query({ ...request, asOfMs: at(9) }), calculation, access);
    expect(before.channels.EMA[2].value).toBe(11);
    expect(after.channels.EMA[2].value).toBeCloseTo(34 / 3);
    expect(calculateIndicator(query, { id: 'MACD', fast: 26, slow: 12, signal: 9 }, access).reason).toBe('invalid-parameters');
  });

  it('reuses bounded immutable calculations, keeps results prefix-invariant and refreshes on revision', () => {
    const { repo, request, query, candle } = read();
    const engine = createIndicatorEngine(1);
    const params = { id: 'EMA', period: 3 } as const;
    const first = engine.calculate(query, params, access);
    expect(engine.calculate(query, { ...params }, access)).toBe(first);
    const prefix = engine.calculate(repo.query({ ...request, toMs: at(5) }), params, access);
    expect(prefix.channels.EMA).toEqual(first.channels.EMA.slice(0, 5));
    expect(engine.calculate(query, params, access)).not.toBe(first);
    repo.ingest(candle.id, 'synthetic', [{ ...rows[2], close: 12, unit: candle.unit,
      availableAtMs: at(9), revision: { id: 'r2', order: 2 }, finality: 'revised' }]);
    const corrected = engine.calculate(repo.query(request), params, access);
    expect(corrected.channels.EMA[2].value).toBeCloseTo(34 / 3);
  });

  it('rejects observations outside the authorized range and unsupported schema versions', () => {
    const { query } = read();
    const params = { id: 'SMA', period: 3 } as const;
    const outside = { ...query, coverage: { ...query.coverage, requested: { fromMs: at(1), toMs: at(8) } } };
    expect(calculateIndicator(outside, params, access).reason).toBe('ineligible-input');
    const wrongSchema = { ...query, observations: [{ ...query.observations[0], version: 2 }, ...query.observations.slice(1)] };
    expect(calculateIndicator(wrongSchema as typeof query, params, access).reason).toBe('ineligible-input');
  });

  it('keeps manual calculations unverified and denies cached access once source rights expire', () => {
    const { registry, candle } = fixtureRegistry();
    const original = registry.getDataset(candle.datasetId)!;
    const dataset = registry.addDataset({ ...original, id: 'manual-technical', origin: 'manual',
      rights: { status: 'approved', allowed: ['acquire', 'retain', 'internalResearch', 'derivedCalculation'],
        expiresAtMs: nowMs + 1 } });
    const series = registry.addSeries({ ...candle, datasetId: dataset.id, origin: 'manual' });
    const repo = new MemoryFeedRepository(registry, () => nowMs);
    expect(repo.ingest(series.id, 'manual', rows.map(row => ({ ...row, unit: series.unit }))).accepted).toBe(rows.length);
    const query = repo.query({ seriesId: series.id, fromMs: start, toMs: at(8), asOfMs: nowMs, purpose: 'derivedCalculation' });
    const engine = createIndicatorEngine();
    const request = { id: 'SMA', period: 3 } as const;
    expect(engine.calculate(query, request, { ...access, purpose: 'internalResearch' })).toMatchObject({
      status: 'available', input: { source: { dataset: { origin: 'manual' } }, quality: ['unverified'] },
    });
    expect(engine.calculate(query, request, { ...access, purpose: 'publicDisplay' }).reason).toBe('permission-denied');
    expect(engine.calculate(query, request, { ...access, nowMs: nowMs + 1 }).reason).toBe('permission-denied');
  });
});
