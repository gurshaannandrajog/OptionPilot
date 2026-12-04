export type OptionType = 'call' | 'put';
export type PremiumMode = 'perBtc' | 'position';
export type GreekMode = 'manual' | 'model';
export type GreekBasis = 'perBtc' | 'contract' | 'position';
export type Greeks = { delta: number; gamma: number; vegaPerIvPoint: number; thetaPerDay: number };
export type PricingInput = {
  optionType: OptionType; spot: number; strike: number; volatility: number;
  timeYears: number; riskFreeRate: number; carry: number;
};

export type Scenario = {
  optionType: OptionType;
  spotLow: number; spotHigh: number; strike: number;
  entryPremiumLow: number; entryPremiumHigh: number;
  premiumMode: PremiumMode; premiumReferenceBtc: number;
  currentIvPct: number; atmIvPct: number; remainingHours: number;
  riskFreePct: number; carryPct: number; expectedHours: number;
  greekMode: GreekMode; greekBasis: GreekBasis; greekReferenceBtc: number;
  manualGreeks: Greeks;
  targetSpotLow: number; targetSpotHigh: number; targetElapsedHours: number; targetIvChangePp: number | null;
  stopSpotLow: number; stopSpotHigh: number; stopElapsedHours: number; stopIvChangePp: number | null;
  quantity: number; exposureBtc: number; lotSize: number;
  spread: number | null; slippage: number | null;
  feePctPerSide: number | null; fixedFeePerSide: number | null;
  accountCapital: number; maxRiskPct: number; premiumStopPct: number; usdInr: number;
};

export const DEFAULT_SCENARIO: Scenario = {
  optionType: 'call', spotLow: 0, spotHigh: 0, strike: 0, entryPremiumLow: 0, entryPremiumHigh: 0,
  premiumMode: 'perBtc', premiumReferenceBtc: 0,
  currentIvPct: 0, atmIvPct: 0, remainingHours: 0, riskFreePct: 0, carryPct: 0, expectedHours: 0,
  greekMode: 'model', greekBasis: 'perBtc', greekReferenceBtc: 0,
  manualGreeks: { delta: 0, gamma: 0, vegaPerIvPoint: 0, thetaPerDay: 0 },
  targetSpotLow: 0, targetSpotHigh: 0, targetElapsedHours: 0, targetIvChangePp: null,
  stopSpotLow: 0, stopSpotHigh: 0, stopElapsedHours: 0, stopIvChangePp: null,
  quantity: 0, exposureBtc: 0, lotSize: 0, spread: null, slippage: null,
  feePctPerSide: null, fixedFeePerSide: null, accountCapital: 0, maxRiskPct: 0,
  premiumStopPct: 0, usdInr: 0,
};
