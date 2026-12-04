import { describe, expect, it } from 'vitest';
import { calculateDashboard, normalizedManualGreeks } from '../src/risk/calculator';
import { affordableLots, isLotMultiple } from '../src/domain/lots';
import { DEFAULT_SCENARIO } from '../src/domain/types';
import { isScenario, scenarioErrors, validateDraft } from '../src/domain/validation';
import { blackScholesPrice } from '../src/math/blackScholes';
import { scenario } from './fixtures';

const point = (n: number) => ({ low: n, high: n });
const calculate = (change: Partial<typeof scenario> = {}) => calculateDashboard({ ...scenario, ...change });

describe('currency, exposure and Greeks', () => {
  it('prices in USD then converts to INR exactly once before calibration', () => {
    const r = calculate({ expectedHours: 2, atmIvPct: 50 });
    expect(r.modelEntry).toEqual(point(100));
    expect(r.tp.raw).toEqual(point(160));
    expect(r.tp.calibrated).toEqual(point(160));
    expect(r.tp.totalNet).toEqual(point(60));
    expect(r.midpoint).toBe(100);
    const converted = calculate({ usdInr: 3, expectedHours: 2, atmIvPct: 50 });
    expect(converted.tp.calibrated).toEqual(point(190));
    expect(converted.expected).toEqual(r.expected);
  });

  it('uses equivalent normalised premiums for both quote denominations, even after resizing', () => {
    const position = { premiumMode: 'position', premiumReferenceBtc: 0.25, entryPremiumLow: 25, entryPremiumHigh: 30 } as const;
    const normalized = { entryPremiumLow: 100, entryPremiumHigh: 120 };
    expect(calculate(position)).toEqual(calculate(normalized));
    const resized = calculate({ ...position, quantity: 3 });
    expect(resized).toEqual(calculate({ ...normalized, quantity: 3 }));
    expect(resized.totalEntryPremium).toEqual({ low: 300, high: 360 });
    expect(resized.sizedContracts).toEqual(calculate(position).sizedContracts);
  });

  it('requires positive quote reference exposure and checks planned exposure', () => {
    expect(scenarioErrors({ ...scenario, premiumMode: 'position', premiumReferenceBtc: 0 })).toContain('Set the BTC reference exposure for the total premium.');
    expect(() => calculate({ quantity: 1e308, exposureBtc: 10 })).toThrow('Total BTC exposure');
  });

  it('normalises contract and position manual Greeks to USD per BTC before applying FX', () => {
    const units = { delta: 0.5, gamma: 0.01, vegaPerIvPoint: 2, thetaPerDay: -4 };
    const s = { ...scenario, greekMode: 'manual', manualGreeks: units, remainingHours: 48, targetElapsedHours: 24, targetIvChangePp: 5 } as const;
    const one = calculateDashboard(s);
    const contract = {
      ...s, greekBasis: 'contract', greekReferenceBtc: 0.5,
      manualGreeks: { delta: 0.25, gamma: 0.005, vegaPerIvPoint: 1, thetaPerDay: -2 },
    } as const;
    const position = {
      ...s, greekBasis: 'position', greekReferenceBtc: 2,
      manualGreeks: { delta: 1, gamma: 0.02, vegaPerIvPoint: 4, thetaPerDay: -8 },
    } as const;
    expect(normalizedManualGreeks(contract)).toEqual(units);
    expect(normalizedManualGreeks(position)).toEqual(units);
    expect(one.tp.selectedGreeks.premium.low).toBeCloseTo(151);
    expect(calculateDashboard(contract).tp.selectedGreeks).toEqual(one.tp.selectedGreeks);
    expect(calculateDashboard(position).tp.selectedGreeks).toEqual(one.tp.selectedGreeks);
    expect(one.tp.observedGreeks).not.toEqual(one.tp.modelGreeks);
  });

  it('keeps target and stop IV and time independent, including negative IV changes', () => {
    const changes = { currentIvPct: 40, remainingHours: 200, targetIvChangePp: 10, stopIvChangePp: -5, targetElapsedHours: 20, stopElapsedHours: 100 };
    const r = calculate(changes);
    const expected = (spot: number, volatility: number, hours: number) => 2 * blackScholesPrice({
      optionType: 'call', spot, strike: 50, volatility, timeYears: hours / 8760, riskFreeRate: 0, carry: 0,
    });
    expect(r.tp.raw.low).toBeCloseTo(expected(130, .50, 180));
    expect(r.sl.raw.low).toBeCloseTo(expected(80, .35, 100));
    expect(r.tp.iv).toBe(50);
    expect(r.sl.iv).toBe(35);
    expect(() => calculate({ ...changes, stopIvChangePp: -41 })).toThrow('SL IV');
  });

  it('uses calibrated rather than raw model premiums for comparison', () => {
    const r = calculate({ entryPremiumLow: 200, entryPremiumHigh: 200 });
    expect(r.tp.calibrated.low - r.tp.modelGreeks.premium.low).toBe(r.tp.modelGreeks.difference.low);
    expect(r.tp.modelGreeks.difference.low).toBe(0);
    expect(r.tp.raw.low).not.toBe(r.tp.calibrated.low);
  });
});

describe('cash flows and risk', () => {
  const same = { targetSpotLow: 100, targetSpotHigh: 100, stopSpotLow: 100, stopSpotHigh: 100 };
  it('charges a ₹10 fixed fee once per side and uses ₹110 entry cash for ROI', () => {
    const r = calculate({ ...same, fixedFeePerSide: 10, accountCapital: 100 });
    expect(r.tp.entryFee).toEqual(point(10));
    expect(r.tp.exitFee).toEqual(point(10));
    expect(r.tp.net).toEqual(point(-20));
    expect(r.tp.roi?.low).toBeCloseTo(-20 / 110 * 100);
    expect(r.maxCapitalContracts).toBe(0);
  });

  it('charges 1% of each applicable transaction value, once per side', () => {
    expect(calculate({ ...same, feePctPerSide: 1 }).tp.net).toEqual(point(-2));
    const r = calculate({ feePctPerSide: 10, fixedFeePerSide: 2, quantity: 3 });
    expect(r.tp.entryFee).toEqual(point(12));
    expect(r.tp.exitFee).toEqual(point(18));
    expect(r.tp.totalFees).toEqual(point(90));
    expect(r.tp.totalNet).toEqual(point(90));
  });

  it('uses the simulated premium once and treats blank costs as zero', () => {
    const r = calculate({ spread: 5, slippage: 3, feePctPerSide: 10 });
    expect(r.tp.simulated).toEqual(point(152));
    expect(r.tp.exitFee.low).toBeCloseTo(15.2);
    expect(r.tp.gross).toEqual(point(52));
    expect(r.tp.net.low).toBeCloseTo(26.8);
    expect(calculate().tp.net).toEqual(calculate({ spread: 0, slippage: 0, feePctPerSide: 0, fixedFeePerSide: 0 }).tp.net);
  });

  it('keeps gross and net P&L per contract and scales totals by quantity and exposure', () => {
    const one = calculate();
    const two = calculate({ exposureBtc: 2, quantity: 2 });
    expect(two.totalExposure).toBe(4);
    expect(two.tp.net.low).toBe(one.tp.net.low * 2);
    expect(two.tp.totalGross.low).toBe(one.tp.gross.low * 4);
    expect(two.tp.totalNet.low).toBe(one.tp.net.low * 4);
  });

  it('uses worst entry and BTC stop costs and stays within both limits', () => {
    const r = calculate({ entryPremiumHigh: 120, stopSpotLow: 70, accountCapital: 450, maxRiskPct: 50, lotSize: 0.1, fixedFeePerSide: 10 });
    expect(r.maxCapitalContracts).toBe(3.4);
    expect(r.maxRiskContracts).toBe(2.8);
    expect(r.sizedContracts).toBe(2.8);
    expect(r.maxLossPerContract.high * r.sizedContracts!).toBeLessThanOrEqual(450);
    expect(r.stopLoss.high * r.sizedContracts!).toBeLessThanOrEqual(r.riskBudget);
  });

  it('rounds decimal lots correctly at and just below the affordability boundary', () => {
    const r = calculate({ entryPremiumLow: 30, entryPremiumHigh: 30, accountCapital: 9, lotSize: 0.1 });
    expect(r.maxCapitalContracts).toBe(0.3);
    expect(affordableLots(8.999999999999998, 30, 0.1)).toBe(0.2);
    expect(isLotMultiple(0.3, 0.1)).toBe(true);
    expect(isLotMultiple(0.31, 0.1)).toBe(false);
    expect(() => affordableLots(1000, 1, 1e-20)).toThrow('Too many lots');
  });

  it('restores a premium-stop trigger separate from the BTC stop and full premium risk', () => {
    const r = calculate({ premiumStopPct: 30, spread: 5, fixedFeePerSide: 2, quantity: 2 });
    expect(r.premiumStop).toEqual(point(70));
    expect(r.premiumStopLoss).toEqual(point(39));
    expect(r.totalPremiumStopLoss).toEqual(point(78));
    expect(r.stopLoss).toEqual(point(49));
    expect(r.totalMaxLoss).toEqual(point(204));
  });

  it('returns unavailable risk and reward/risk when the assumed stop does not lose', () => {
    const r = calculate({ stopSpotLow: 110, stopSpotHigh: 125 });
    expect(r.maxRiskContracts).toBeNull();
    expect(r.sizedContracts).toBeNull();
    expect(r.rr).toBeNull();
  });

  it('does not infer reward/risk when either leg crosses zero', () => {
    expect(calculate({ stopSpotLow: 80, stopSpotHigh: 110 }).rr).toBeNull();
    expect(calculate({ targetSpotLow: 80, targetSpotHigh: 130 }).rr).toBeNull();
  });

  it('supports zero premiums and returns unavailable ROI if entry cash can be zero', () => {
    const zero = calculate({ entryPremiumLow: 0, entryPremiumHigh: 0 });
    expect(zero.tp.roi).toBeNull();
    expect(zero.maxCapitalContracts).toBeNull();
    expect(calculate({ entryPremiumLow: 0, entryPremiumHigh: 100 }).tp.roi).toBeNull();
  });
});

describe('range mathematics and validation', () => {
  it('keeps equal endpoints equivalent to an independently worked scalar scenario', () => {
    const r = calculate({ spread: 3 });
    expect(r.tp.raw).toEqual(point((130 - 50) * 2));
    expect(r.sl.raw).toEqual(point((80 - 50) * 2));
    expect(r.tp.net).toEqual(point(57));
    expect(r.sl.net).toEqual(point(-43));
    expect(r.rr?.low).toBeCloseTo(57 / 43);
    expect(r.rr?.high).toBeCloseTo(57 / 43);
  });

  it('includes a fixed Greek quadratic interior extremum and labels negative premiums', () => {
    const r = calculate({
      strike: 100, targetSpotLow: 60, targetSpotHigh: 90, entryPremiumLow: 1, entryPremiumHigh: 1,
      greekMode: 'manual', manualGreeks: { delta: 0.50, gamma: .02, thetaPerDay: 0, vegaPerIvPoint: 0 },
    });
    expect(r.tp.selectedGreeks.premium).toEqual({ low: -11.5, high: -7, kind: 'bound' });
    expect(r.tp.selectedGreeks.invalidPremium).toBe(true);
    expect(r.tp.selectedGreeks.differenceOuter?.kind).toBe('outer');
    expect(r.tp.simulated.low).toBeGreaterThanOrEqual(0);
  });

  it('fixes the identified interior extremum fixture at fixed entry and labels variable Greeks as sampled', () => {
    const params = { usdInr: 1, remainingHours: 8760, currentIvPct: 20, strike: 100, targetSpotLow: 60, targetSpotHigh: 90 };
    const r = calculate(params);
    expect(r.tp.modelGreeks.premium.low).toBeLessThan(92.66);
    expect(r.tp.modelGreeks.premium.kind).toBe('bound');
    expect(calculate({ ...params, spotHigh: 110 }).tp.modelGreeks.premium.kind).toBe('sampled');
  });

  it('uses call and put monotonicity for calibrated bounds and includes interior cash outcomes', () => {
    for (const optionType of ['call', 'put'] as const) {
      const input = { optionType, strike: 100, spotLow: 90, spotHigh: 110, entryPremiumLow: 20, entryPremiumHigh: 60,
        targetSpotLow: 80, targetSpotHigh: 120, spread: 5, feePctPerSide: 25, fixedFeePerSide: 2 };
      const r = calculate(input).tp;
      for (const entry of [90, 94, 100, 108, 110]) for (const spot of [80, 95, 100, 113, 120]) for (const premium of [20, 29, 40, 60]) {
        const p = calculate({ ...input, spotLow: entry, spotHigh: entry, targetSpotLow: spot, targetSpotHigh: spot,
          entryPremiumLow: premium, entryPremiumHigh: premium }).tp;
        for (const [outer, inner] of [[r.calibrated, p.calibrated], [r.net, p.net], [r.roi!, p.roi!]]) {
          expect(inner.low).toBeGreaterThanOrEqual(outer.low - 1e-10);
          expect(inner.high).toBeLessThanOrEqual(outer.high + 1e-10);
        }
      }
    }
  });

  it('bounds jointly attainable reward/risk with shared entry inputs', () => {
    const wide = { spotHigh: 110, entryPremiumHigh: 120, targetSpotHigh: 140, stopSpotHigh: 85, feePctPerSide: 1 };
    const r = calculate(wide);
    const ratios: number[] = [];
    for (const spot of [100, 105, 110]) for (const premium of [100, 110, 120]) for (const tp of [130, 140]) for (const sl of [80, 85]) {
      const sample = calculate({ ...wide, spotLow: spot, spotHigh: spot, entryPremiumLow: premium, entryPremiumHigh: premium,
        targetSpotLow: tp, targetSpotHigh: tp, stopSpotLow: sl, stopSpotHigh: sl });
      ratios.push(sample.tp.net.low / -sample.sl.net.low);
    }
    expect(r.rr).toEqual({ low: Math.min(...ratios), high: Math.max(...ratios), kind: 'bound' });
  });

  it('distinguishes incomplete inputs from invalid scenarios and checks finite structure', () => {
    expect(validateDraft(DEFAULT_SCENARIO).missing.length).toBeGreaterThan(0);
    expect(validateDraft(DEFAULT_SCENARIO).errors).toEqual([]);
    expect(scenarioErrors({ ...scenario, quantity: 1.5 })).toContain('Quantity must be a whole multiple of the decimal lot increment.');
    expect(isScenario({ ...scenario, optionType: 'other' })).toBe(false);
    expect(isScenario({ ...scenario, expectedHours: null })).toBe(false);
    expect(isScenario({ ...scenario, spotLow: Infinity })).toBe(false);
    expect(isScenario({ ...scenario, entryPremiumLow: NaN })).toBe(false);
    expect(isScenario({ ...scenario, spotLow: 101 })).toBe(false);
    expect(isScenario({ ...scenario, targetElapsedHours: -1 })).toBe(false);
    expect(isScenario({ ...scenario, usdInr: 0 })).toBe(false);
    expect(isScenario({ ...scenario, feePctPerSide: 101 })).toBe(false);
  });

  it('reports financial overflow, without overflowing a valid 100% risk budget', () => {
    expect(() => calculate({ usdInr: 1e308 })).toThrow('Theoretical INR premium');
    expect(calculate({ accountCapital: 1e308, maxRiskPct: 100, usdInr: 1, lotSize: 1e308, quantity: 1e308, exposureBtc: 1e-308,
      entryPremiumLow: 0, entryPremiumHigh: 0, targetSpotLow: 100, targetSpotHigh: 100, stopSpotLow: 100, stopSpotHigh: 100 }).riskBudget).toBe(1e308);
  });
});
