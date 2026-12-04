import { DEFAULT_SCENARIO } from '../src/domain/types';
import type { Scenario } from '../src/domain/types';

export const scenario: Scenario = {
  ...DEFAULT_SCENARIO, spotLow: 100, spotHigh: 100, strike: 50, entryPremiumLow: 100, entryPremiumHigh: 100,
  targetSpotLow: 130, targetSpotHigh: 130, stopSpotLow: 80, stopSpotHigh: 80,
  quantity: 1, lotSize: 1, exposureBtc: 1, usdInr: 2, accountCapital: 1000, maxRiskPct: 10,
};

export const v1 = {
  optionType: 'call', spot: 90000, strike: 90000, entryPremium: 600,
  currentIvPct: 55, atmIvPct: 55, remainingHours: 48, riskFreePct: 0, carryPct: 0,
  delta: 0.5, gamma: 0.0001, vegaPerIvPoint: 12, thetaPerDay: -48,
  expectedHours: 2, targetSpot: 90500, targetElapsedHours: 1, targetIvChangePp: 0,
  stopSpot: 89700, stopElapsedHours: 0.5, stopIvChangePp: -5, exitAdjustment: 5,
  quantity: 1, multiplier: 0.001, lotSize: 1, feePctPerSide: 1, fixedFeePerSide: 2,
  accountCapital: 10000, maxRiskPct: 1, premiumStopPct: 30, usdInr: 83.5,
};

export const v2 = {
  optionType: 'call', spotLow: 7000000, spotHigh: 7100000, strike: 6900000,
  entryPremiumLow: 100, entryPremiumHigh: 105, currentIvPct: 50, atmIvPct: 50, remainingHours: 48,
  riskFreePct: 0, carryPct: 0, expectedHours: 8, targetSpotLow: 7200000, targetSpotHigh: 7300000,
  targetElapsedHours: 2, targetIvChangePp: null, stopSpotLow: 6600000, stopSpotHigh: 6700000,
  stopElapsedHours: 1, stopIvChangePp: null, exitAdjustment: 2, quantity: 0.3,
  exposureBtc: 0.01, lotSize: 0.1, feePctPerSide: null, fixedFeePerSide: null,
  accountCapital: 1000, maxRiskPct: 10, premiumStopPct: 20, usdInr: 82,
};
