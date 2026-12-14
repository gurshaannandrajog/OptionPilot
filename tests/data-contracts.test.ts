// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { normalizeInput, secondsToUtcMs } from '../src/data/adapters';
import { dayMs, minuteMs, weekMs } from '../src/data/contracts';
import type { Dataset } from '../src/data/contracts';
import { fixtureNowMs, fixtureRegistry, fixtureStartMs, minuteCandles, recordedFunding, recordedMinutes } from '../src/data/fixtures';

describe('CDF-01 instrument and series identity', () => {
  it('keeps venue, market, currency, option terms and provider symbol mappings distinct', () => {
    const { registry, listing, spot, perpetual } = fixtureRegistry();
    const otherVenue = registry.addInstrument({ ...listing, venueId: 'fixture-market-b', market: 'spot', contract: 'cash' });
    const sameSymbolPerpetual = registry.addInstrument({ ...listing, market: 'perpetual', contract: 'inverse' });
    const expiryMs = fixtureStartMs + dayMs;
    const option = { ...listing, market: 'option', contract: 'linear', expiryMs, strike: 100, optionSide: 'call' } as const;
    const options = [option, { ...option, expiryMs: expiryMs + dayMs }, { ...option, strike: 120 },
      { ...option, optionSide: 'put' } as const].map(item => registry.addInstrument(item));
    expect(new Set([spot, otherVenue, perpetual, sameSymbolPerpetual, ...options].map(item => item.id)).size).toBe(8);
    expect(() => registry.addSymbolMapping('fixture-recorder', 'v1', 'XBTUSD', otherVenue.id)).toThrow('ambiguous');
    registry.addSymbolMapping('fixture-recorder', 'v2', 'XBTUSD', otherVenue.id);
    expect(registry.resolveSymbol('fixture-recorder', 'v1', 'XBTUSD')).toBe(spot.id);
    expect(registry.resolveSymbol('fixture-recorder', 'v2', 'XBTUSD')).toBe(otherVenue.id);
    expect(registry.getInstrument(perpetual.id)?.quoteAssetId).toBe('USDT');
  });

  it('represents ETH, SOL, equity, macro and explicit aggregate coverage', () => {
    const { registry, listing, candle } = fixtureRegistry();
    const assets = ['ETH', 'SOL'].map(baseAssetId => registry.addInstrument({
      ...listing, baseAssetId, listingId: baseAssetId + '-USD', market: 'spot', contract: 'cash',
    }));
    const equity = registry.addInstrument({ ...listing, listingId: 'EQUITY', baseAssetId: 'EQUITY', market: 'equity', contract: 'cash' });
    const macro = registry.addMacro({ id: 'fixture-macro', name: 'Fixture Macro' });
    const basket = registry.addAggregate({ id: 'fixture-basket', name: 'Fixture Basket', coverage: 'two instruments',
      constituents: assets });
    expect(registry.getAggregate(basket.id)?.constituents).toEqual(assets);
    expect(registry.addSeries({ ...candle, subject: macro, metricId: 'macro-index', interval: null,
      unit: { kind: 'indexPoints' } }).subject).toEqual(macro);
    const session = registry.addSeries({ ...candle, subject: equity,
      unit: { ...candle.unit, kind: 'price', quoteAssetId: 'USD', per: 'base', denominatorId: 'EQUITY' },
      interval: { kind: 'session', calendarId: 'XNYS', label: 'daily' } });
    expect(normalizeInput(registry, session.id, 'synthetic', minuteCandles(1)[0], fixtureNowMs))
      .toEqual({ reason: 'unsupported-calendar' });
  });

  it('canonicalizes parameter order and isolates methodology, cadence, coverage and origin', () => {
    const { registry, candle, recordedCandle, manualCandle, perpetual } = fixtureRegistry();
    const a = registry.addSeries({ ...candle, parameters: { b: 2, a: true } });
    const b = registry.addSeries({ ...candle, parameters: { a: true, b: 2 } });
    expect(a).toBe(b);
    const alternate = [
      registry.addSeries({ ...candle, coverage: 'subset' }),
      registry.addSeries({ ...candle, methodVersion: 'v2' }),
      registry.addSeries({ ...candle, interval: { kind: 'utc', durationMs: minuteMs, stage: 'aggregate' } }),
    ];
    expect(new Set([candle, recordedCandle, manualCandle, ...alternate].map(series => series.id)).size).toBe(6);
    expect(() => registry.addSeries({ ...candle, unit: { kind: 'price', quoteAssetId: 'USDT', per: 'base',
      denominatorId: 'BTC' } })).toThrow('invalid-series');
    expect(() => registry.addSeries({ ...candle, unit: { kind: 'price', quoteAssetId: 'USD', per: 'base',
      denominatorId: 'USD' } })).toThrow('invalid-series');
    const quote = { kind: 'price', quoteAssetId: 'USDT', per: 'base', denominatorId: 'BTC' } as const;
    const mark = registry.addSeries({ ...candle, subject: perpetual, unit: quote, metricId: 'mark-price' });
    const index = registry.addSeries({ ...candle, subject: perpetual, unit: quote, metricId: 'index-price' });
    expect(mark.id).not.toBe(index.id);
  });
});

describe('CDF-02–05 normalization and validation', () => {
  it('normalizes two fixture formats to equivalent candle values with independent provenance', () => {
    const { registry, candle, recordedCandle } = fixtureRegistry();
    const [native] = minuteCandles(1);
    const [recorded] = recordedMinutes(1);
    const a = normalizeInput(registry, candle.id, 'synthetic', native, fixtureNowMs);
    const b = normalizeInput(registry, recordedCandle.id, 'recorded', recorded, fixtureNowMs);
    expect(a).toMatchObject({ observation: { version: 1, high: 102, low: 99, close: 101, open: 100,
      startMs: fixtureStartMs, endMs: fixtureStartMs + minuteMs, quoteVolume: 201, tradeCount: 4,
      metadata: { origin: 'synthetic', datasetId: candle.datasetId, quality: ['synthetic'] } } });
    expect(b).toMatchObject({ observation: { version: 1, high: 102, low: 99, close: 101, open: 100,
      startMs: fixtureStartMs, endMs: fixtureStartMs + minuteMs, quoteVolume: 201, tradeCount: 4,
      metadata: { origin: 'synthetic', datasetId: recordedCandle.datasetId,
        source: { timeUnit: 'seconds', valueEncoding: 'decimal-string' } } } });
    expect(normalizeInput(registry, recordedCandle.id, 'recorded', { ...recorded, symbol: 'XBTUSDT-P' }, fixtureNowMs))
      .toEqual({ reason: 'invalid-identity' });
  });

  it.each([['0.01', 0.0001], ['-0.01', -0.0001], ['0', 0]])('normalizes funding %s as a decimal', (value, expected) => {
    const { registry, funding } = fixtureRegistry();
    expect(normalizeInput(registry, funding.id, 'recorded', { ...recordedFunding(funding.unit), value }, fixtureNowMs))
      .toMatchObject({ observation: { value: expected, unit: { basis: 'funding', durationMs: 28_800_000 },
        metadata: { source: { valueEncoding: 'percent-string', timeUnit: 'seconds' } } } });
  });

  it.each(['', ' 1', '1 ', '1e2', '0x1', '1,2', 'NaN', 'Infinity', '00.2', '9'.repeat(400), '0.' + '0'.repeat(400) + '1'])(
    'rejects an ambiguous or unrepresentable decimal %j', value => {
      const { registry, funding } = fixtureRegistry();
      expect(normalizeInput(registry, funding.id, 'recorded', { ...recordedFunding(funding.unit), value }, fixtureNowMs))
        .toEqual({ reason: 'invalid-value' });
    });

  it('rejects a cyclic unit at the runtime boundary without throwing', () => {
    const { registry, candle } = fixtureRegistry();
    const unit = { ...candle.unit, detail: {} };
    unit.detail = unit;
    expect(normalizeInput(registry, candle.id, 'synthetic', { ...minuteCandles(1)[0], unit }, fixtureNowMs))
      .toEqual({ reason: 'invalid-unit' });
  });

  it('allows a declared signed future price and requires a separate IV annualization basis', () => {
    const { registry, listing, candle, funding } = fixtureRegistry();
    registry.addAsset({ id: 'FUEL', type: 'commodity', code: 'FUEL', name: 'Fixture commodity' });
    const subject = registry.addInstrument({ ...listing, baseAssetId: 'FUEL', market: 'future', contract: 'linear',
      expiryMs: fixtureStartMs + 7 * dayMs, priceBounds: 'signed' });
    const signed = registry.addSeries({ ...candle, subject,
      unit: { kind: 'price', per: 'base', denominatorId: 'FUEL', quoteAssetId: 'USD' } });
    expect(normalizeInput(registry, signed.id, 'synthetic', {
      ...minuteCandles(1)[0], unit: signed.unit, open: -10, close: -9, low: -11, high: -8,
    }, fixtureNowMs)).toHaveProperty('observation');
    const option = registry.addInstrument({ ...listing, market: 'option', contract: 'linear', optionSide: 'call',
      expiryMs: fixtureStartMs + 7 * dayMs, strike: 100 });
    const optionSeries = { ...funding, subject: option, metricId: 'implied-volatility', method: 'fixture-iv' };
    expect(() => registry.addSeries(optionSeries)).toThrow('invalid-series');
    const iv = registry.addSeries({ ...optionSeries, unit: { kind: 'decimal', basis: 'iv', yearBasisDays: 365 } });
    expect(iv.unit).toEqual({ kind: 'decimal', basis: 'iv', yearBasisDays: 365 });
    expect(normalizeInput(registry, iv.id, 'synthetic', {
      version: 1, kind: 'scalar', atMs: fixtureStartMs, availableAtMs: fixtureStartMs, unit: iv.unit,
      revision: { id: 'r1', order: 1 }, finality: 'final', value: -0.01,
    }, fixtureNowMs)).toEqual({ reason: 'invalid-value' });
  });

  it('distinguishes absent, zero and non-finite values and labels manual data', () => {
    const { registry, manualCandle } = fixtureRegistry();
    const [row] = minuteCandles(1);
    const result = normalizeInput(registry, manualCandle.id, 'manual',
      { ...row, baseVolume: 0, takerBuyBaseVolume: null, quoteVolume: undefined, tradeCount: 0, availableAtMs: null },
      fixtureNowMs);
    expect(result).toMatchObject({ observation: { baseVolume: 0, quoteVolume: null, takerBuyBaseVolume: null, tradeCount: 0,
      metadata: { origin: 'manual', quality: ['unverified', 'availability-unknown'], availableAtMs: null } } });
    expect(normalizeInput(registry, manualCandle.id, 'synthetic', row, fixtureNowMs)).toEqual({ reason: 'unsupported-origin' });
  });

  it.each([
    { high: 99 }, { low: 102 }, { open: 0 }, { close: Infinity }, { open: NaN }, { open: '100' },
    { tradeCount: -1 }, { tradeCount: 0.1 }, { tradeCount: Number.MAX_SAFE_INTEGER + 1 },
    { takerBuyBaseVolume: 3 }, { baseVolume: -1 }, { quoteVolume: -1 },
  ])('rejects invalid candle values %j', overrides => {
    const { registry, candle } = fixtureRegistry();
    expect(normalizeInput(registry, candle.id, 'synthetic', { ...minuteCandles(1)[0], ...overrides }, fixtureNowMs))
      .toEqual({ reason: 'invalid-value' });
  });

  it('checks explicit timestamp range and units, Monday UTC anchoring and publication consistency', () => {
    const { registry, candle } = fixtureRegistry();
    const [input] = minuteCandles(1);
    const week = registry.addSeries({ ...candle, interval: { kind: 'utc', durationMs: weekMs, stage: 'native' } });
    const endMs = fixtureStartMs + weekMs;
    expect(normalizeInput(registry, week.id, 'synthetic', { ...input, endMs, availableAtMs: endMs }, endMs))
      .toHaveProperty('observation');
    expect(normalizeInput(registry, week.id, 'synthetic', {
      ...input, startMs: fixtureStartMs + dayMs, endMs: endMs + dayMs, availableAtMs: null,
    }, endMs + dayMs)).toEqual({ reason: 'invalid-time' });
    for (const fields of [{ startMs: input.startMs / 1000 }, { endMs: Infinity }, { startMs: input.startMs + 1 },
      { availableAtMs: input.startMs }, { availableAtMs: fixtureNowMs + 1 }, { closed: false }]) {
      expect(normalizeInput(registry, candle.id, 'synthetic', { ...input, ...fields }, fixtureNowMs))
        .toEqual({ reason: 'invalid-time' });
    }
    expect(secondsToUtcMs(8_640_000_000_000)).toBe(8_640_000_000_000_000);
    expect(secondsToUtcMs(8_640_000_000_001)).toBeUndefined();
    expect(secondsToUtcMs(1.5)).toBeUndefined();
  });

  it('fails closed for unknown, expired or unauthorized acquisition before examining payload', () => {
    const { registry, candle } = fixtureRegistry();
    const original = registry.getDataset(candle.datasetId)!;
    const policies: Dataset['rights'][] = [
      { ...original.rights, status: 'unknown' }, { ...original.rights, status: 'review-required' },
      { ...original.rights, expiresAtMs: fixtureNowMs }, { ...original.rights, allowed: ['acquire'] },
    ];
    const payload = new Proxy({}, { get: () => { throw Error('payload read'); } });
    for (const [index, rights] of policies.entries()) {
      const dataset = registry.addDataset({ ...original, id: 'blocked-' + index, rights });
      const series = registry.addSeries({ ...candle, datasetId: dataset.id });
      expect(normalizeInput(registry, series.id, 'synthetic', payload, fixtureNowMs)).toEqual({ reason: 'permission-denied' });
    }
    expect(normalizeInput(registry, 'unknown', 'synthetic', {}, fixtureNowMs)).toEqual({ reason: 'unknown-series' });
  });
});
