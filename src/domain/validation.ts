import type { Scenario } from './types';
import { DEFAULT_SCENARIO } from './types';
import { isLotMultiple } from './lots';

const positive = {
  spotLow: 'low BTC entry', spotHigh: 'high BTC entry', strike: 'strike',
  targetSpotLow: 'low BTC target', targetSpotHigh: 'high BTC target',
  stopSpotLow: 'low BTC stop', stopSpotHigh: 'high BTC stop',
  quantity: 'contract quantity', exposureBtc: 'BTC per contract', lotSize: 'lot increment', usdInr: 'USD/INR rate',
} as const;

const nonnegative = {
  entryPremiumLow: 'low observed premium', entryPremiumHigh: 'high observed premium',
  currentIvPct: 'current IV', atmIvPct: 'ATM IV', remainingHours: 'time to expiry',
  expectedHours: 'expected move horizon', targetElapsedHours: 'time to TP', stopElapsedHours: 'time to SL',
  accountCapital: 'account capital', maxRiskPct: 'risk budget percentage', premiumStopPct: 'premium stop percentage',
  premiumReferenceBtc: 'premium reference exposure', greekReferenceBtc: 'Greek reference exposure',
} as const;

const nullable = ['targetIvChangePp', 'stopIvChangePp', 'spread', 'slippage', 'feePctPerSide', 'fixedFeePerSide'] as const;
type NumericKey = { [K in keyof Scenario]: Scenario[K] extends number ? K : never }[keyof Scenario];

export function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

// Shape checking is separate so a persisted draft can contain incomplete inputs.
export function decodeScenario(value: unknown, draft = false): Scenario | null {
  if (!record(value) || !record(value.manualGreeks)) return null;
  if (value.optionType !== 'call' && value.optionType !== 'put') return null;
  if (value.premiumMode !== 'perBtc' && value.premiumMode !== 'position') return null;
  if (value.greekMode !== 'manual' && value.greekMode !== 'model') return null;
  if (value.greekBasis !== 'perBtc' && value.greekBasis !== 'contract' && value.greekBasis !== 'position') return null;
  const { optionType, premiumMode, greekMode, greekBasis } = value;
  const s: Scenario = { ...DEFAULT_SCENARIO, optionType, premiumMode, greekMode, greekBasis, manualGreeks: { ...DEFAULT_SCENARIO.manualGreeks } };
  const keys = [...Object.keys(positive), ...Object.keys(nonnegative), 'riskFreePct', 'carryPct'] as NumericKey[];
  for (const key of keys) {
    const v = value[key];
    if (draft && v === null) s[key] = NaN;
    else if (typeof v === 'number' && Number.isFinite(v)) s[key] = v;
    else return null;
  }
  for (const key of nullable) {
    const v = value[key];
    if (v === null || (typeof v === 'number' && Number.isFinite(v))) s[key] = v;
    else return null;
  }
  for (const key of Object.keys(s.manualGreeks) as (keyof Scenario['manualGreeks'])[]) {
    const v = value.manualGreeks[key];
    if (draft && v === null) s.manualGreeks[key] = NaN;
    else if (typeof v === 'number' && Number.isFinite(v)) s.manualGreeks[key] = v;
    else return null;
  }
  return s;
}

export function validateDraft(s: Scenario) {
  const missing: string[] = [];
  const errors: string[] = [];
  for (const key of Object.keys(positive) as (keyof typeof positive)[]) {
    const v = s[key];
    if (v === 0 || Number.isNaN(v)) missing.push(`Enter a positive ${positive[key]}.`);
    else if (!Number.isFinite(v) || v < 0) errors.push(`The ${positive[key]} must be finite and positive.`);
  }
  for (const key of Object.keys(nonnegative) as (keyof typeof nonnegative)[]) {
    const v = s[key];
    if (Number.isNaN(v)) missing.push(`Enter ${nonnegative[key]} (zero is allowed where applicable).`);
    else if (!Number.isNaN(v) && (!Number.isFinite(v) || v < 0)) errors.push(`The ${nonnegative[key]} must be finite and nonnegative.`);
  }
  if (s.premiumMode === 'position' && s.premiumReferenceBtc === 0) missing.push('Set the BTC reference exposure for the total premium.');
  if (s.greekMode === 'manual' && s.greekBasis !== 'perBtc' && s.greekReferenceBtc === 0) missing.push('Set the BTC reference exposure for the manual Greeks.');
  if (s.optionType !== 'call' && s.optionType !== 'put') errors.push('Select Call or Put.');
  for (const [low, high, label] of [
    [s.spotLow, s.spotHigh, 'BTC entry'], [s.entryPremiumLow, s.entryPremiumHigh, 'Observed premium'],
    [s.targetSpotLow, s.targetSpotHigh, 'BTC target'], [s.stopSpotLow, s.stopSpotHigh, 'BTC stop'],
  ] as const) if (low > high && (high > 0 || label === 'Observed premium')) errors.push(`${label}: high must be at least low.`);
  if (s.targetElapsedHours > s.remainingHours || s.stopElapsedHours > s.remainingHours) errors.push('TP and SL time cannot exceed time to expiry.');
  if (s.maxRiskPct > 100 || s.premiumStopPct > 100) errors.push('Risk budget and premium stop percentages cannot exceed 100%.');
  if (!Number.isFinite(s.riskFreePct) || !Number.isFinite(s.carryPct)) errors.push('Pricing rates must be finite.');
  for (const [key, label] of [
    ['spread', 'Spread'], ['slippage', 'Slippage'], ['feePctPerSide', 'Fee percentage'], ['fixedFeePerSide', 'Fixed fee'],
  ] as const) {
    const v = s[key];
    if (v !== null && (!Number.isFinite(v) || v < 0)) errors.push(`${label} must be blank or finite and nonnegative.`);
  }
  if ((s.feePctPerSide ?? 0) > 100) errors.push('Fee per side cannot exceed 100%.');
  for (const [change, label] of [[s.targetIvChangePp, 'TP'], [s.stopIvChangePp, 'SL']] as const) {
    if (change !== null && (!Number.isFinite(change) || !Number.isFinite(s.currentIvPct + change) || s.currentIvPct + change < 0)) {
      errors.push(`${label} IV change must be finite and produce nonnegative volatility.`);
    }
  }
  if (!Object.values(s.manualGreeks).every(Number.isFinite)) errors.push('Enter four finite manual Greek values.');
  if (s.quantity > 0 && s.lotSize > 0 && Number.isFinite(s.quantity) && Number.isFinite(s.lotSize) && !isLotMultiple(s.quantity, s.lotSize)) {
    errors.push('Quantity must be a whole multiple of the decimal lot increment.');
  }
  if (s.quantity > 0 && s.exposureBtc > 0 && !(Number.isFinite(s.quantity * s.exposureBtc) && s.quantity * s.exposureBtc > 0)) {
    errors.push('Total BTC exposure is outside the supported numeric range.');
  }
  return { missing, errors };
}

export function scenarioErrors(s: Scenario): string[] {
  const result = validateDraft(s);
  return [...result.errors, ...result.missing];
}

export function isScenario(value: unknown): value is Scenario {
  const s = decodeScenario(value);
  return s !== null && scenarioErrors(s).length === 0;
}
