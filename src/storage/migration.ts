import { DEFAULT_SCENARIO } from '../domain/types';
import type { PremiumMode, Scenario } from '../domain/types';
import { isScenario, record } from '../domain/validation';

export type LegacyScenario = {
  version: 1 | 2; origin: string; id: string; name: string;
  createdAt?: string; exportedAt?: string; scenario: unknown; draft?: boolean;
};
export type MigrationChoices =
  | { fx: number }
  | { fx: number; btcCurrency: 'USD' | 'INR'; cashCurrency: 'USD' | 'INR'; premiumMode: PremiumMode; referenceBtc: number };

function numberFrom(source: Record<string, unknown>, key: string, draft = false) {
  const value = source[key];
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (draft && (value === null || value === undefined)) return NaN;
  throw new Error(`Legacy field "${key}" is missing or invalid. The original record was retained.`);
}

function optionalFrom(source: Record<string, unknown>, key: string, draft: boolean) {
  if (source[key] === null || (draft && source[key] === undefined)) return null;
  return numberFrom(source, key, draft);
}

export function migrateScenario(legacy: LegacyScenario, choices?: MigrationChoices): Scenario {
  const v = legacy.scenario;
  if (!record(v) || (v.optionType !== 'call' && v.optionType !== 'put')) throw new Error('Legacy scenario structure or option type is invalid.');
  if (legacy.version === 2 && (!choices || !('btcCurrency' in choices))) {
    throw new Error('Confirm the original BTC and cash currencies, FX rate and premium denomination to recover this V2 record.');
  }
  const fx = choices?.fx ?? v.usdInr;
  if (typeof fx !== 'number' || !Number.isFinite(fx) || fx <= 0) {
    throw new Error('Enter a positive INR per USD rate to recover this legacy record.');
  }
  const n = (key: string) => numberFrom(v, key, legacy.draft);
  const common = {
    ...DEFAULT_SCENARIO, optionType: v.optionType,
    currentIvPct: n('currentIvPct'), atmIvPct: n('atmIvPct'), remainingHours: n('remainingHours'),
    riskFreePct: n('riskFreePct'), carryPct: n('carryPct'), expectedHours: n('expectedHours'),
    targetElapsedHours: n('targetElapsedHours'), stopElapsedHours: n('stopElapsedHours'),
    targetIvChangePp: optionalFrom(v, 'targetIvChangePp', !!legacy.draft),
    stopIvChangePp: optionalFrom(v, 'stopIvChangePp', !!legacy.draft),
    feePctPerSide: optionalFrom(v, 'feePctPerSide', !!legacy.draft),
    quantity: n('quantity'), lotSize: n('lotSize'), maxRiskPct: n('maxRiskPct'), premiumStopPct: n('premiumStopPct'), usdInr: fx,
  } satisfies Scenario;
  const optionalCash = (key: string, factor: number) => {
    const value = optionalFrom(v, key, !!legacy.draft);
    return value === null ? null : value * factor;
  };
  let result: Scenario;
  if (legacy.version === 1) {
    result = {
      ...common, spotLow: n('spot'), spotHigh: n('spot'), strike: n('strike'),
      targetSpotLow: n('targetSpot'), targetSpotHigh: n('targetSpot'),
      stopSpotLow: n('stopSpot'), stopSpotHigh: n('stopSpot'),
      entryPremiumLow: n('entryPremium') * fx, entryPremiumHigh: n('entryPremium') * fx,
      exposureBtc: n('multiplier'), accountCapital: n('accountCapital') * fx,
      fixedFeePerSide: optionalCash('fixedFeePerSide', fx), spread: optionalCash('exitAdjustment', fx),
      greekMode: 'manual', manualGreeks: { delta: n('delta'), gamma: n('gamma'), vegaPerIvPoint: n('vegaPerIvPoint'), thetaPerDay: n('thetaPerDay') },
    };
  } else {
    if (!choices || !('btcCurrency' in choices)) throw new Error('Confirm the original V2 units.');
    const cash = choices.cashCurrency === 'USD' ? fx : 1;
    const usd = (key: string) => n(key) / (choices.btcCurrency === 'INR' ? fx : 1);
    if (choices.premiumMode === 'position' && (!Number.isFinite(choices.referenceBtc) || choices.referenceBtc <= 0)) {
      throw new Error('Enter the positive BTC exposure covered by the original total premium.');
    }
    result = {
      ...common, spotLow: usd('spotLow'), spotHigh: usd('spotHigh'), strike: usd('strike'),
      targetSpotLow: usd('targetSpotLow'), targetSpotHigh: usd('targetSpotHigh'),
      stopSpotLow: usd('stopSpotLow'), stopSpotHigh: usd('stopSpotHigh'),
      entryPremiumLow: n('entryPremiumLow') * cash, entryPremiumHigh: n('entryPremiumHigh') * cash,
      premiumMode: choices.premiumMode, premiumReferenceBtc: choices.premiumMode === 'position' ? choices.referenceBtc : 0,
      exposureBtc: n('exposureBtc'), accountCapital: n('accountCapital') * cash,
      fixedFeePerSide: optionalCash('fixedFeePerSide', cash), spread: optionalCash('exitAdjustment', cash),
    };
  }
  const values = [...Object.values(result), ...Object.values(result.manualGreeks)];
  if (values.some(value => value === Infinity || value === -Infinity)) throw new Error('Legacy values exceed the supported range after conversion.');
  if (!legacy.draft && !isScenario(result)) throw new Error('Recovered inputs are incomplete or invalid. Convert to an editable draft to correct them.');
  return result;
}
