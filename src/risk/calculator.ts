import type { Greeks, PricingInput, Scenario } from '../domain/types';
import { scenarioErrors } from '../domain/validation';
import { affordableLots } from '../domain/lots';
import { blackScholesPrice, blackScholesGreeks } from '../math/blackScholes';
import { greekEstimate } from '../math/greeks';
import { calculateExpectedMove } from '../math/expectedMove';
import { cashFlows, entryCashPerContract, simulatedExit } from './cashFlows';
import { endpoints, extent, finite, quadraticPoints, samples, scale } from './ranges';
import type { ClassifiedRange, Range } from './ranges';

const yearHours = 365 * 24;
const range = (low: number, high: number): Range => ({ low, high });

function pricing(s: Scenario, spot: number, iv: number, hours: number): PricingInput {
  return {
    optionType: s.optionType, spot, strike: s.strike, volatility: iv / 100, timeYears: hours / yearHours,
    riskFreeRate: s.riskFreePct / 100, carry: s.carryPct / 100,
  };
}

function priceInr(s: Scenario, p: PricingInput): number {
  return finite(blackScholesPrice(p) * s.usdInr, 'Theoretical INR premium');
}

export function normalizedManualGreeks(s: Scenario): Greeks {
  const divisor = s.greekBasis === 'perBtc' ? 1 : s.greekReferenceBtc;
  if (!Number.isFinite(divisor) || divisor <= 0) throw new RangeError('A positive BTC reference is required for manual Greeks.');
  const g = s.manualGreeks;
  return {
    delta: finite(g.delta / divisor, 'Delta'), gamma: finite(g.gamma / divisor, 'Gamma'),
    vegaPerIvPoint: finite(g.vegaPerIvPoint / divisor, 'Vega'),
    thetaPerDay: finite(g.thetaPerDay / divisor, 'Theta'),
  };
}

function calibratedPrice(raw: number, premium: number, modelEntry: number) {
  return Math.max(0, finite((raw - modelEntry) + premium, 'Entry-calibrated premium'));
}

function greekPrice(s: Scenario, p: number, g: Greeks, move: number, leg: Leg) {
  const changeUsd = greekEstimate(0, g, move, leg.ivChange, leg.hours);
  return finite(p + finite(changeUsd * s.usdInr, 'INR Greek premium change'), 'Greek premium');
}

function legFor(s: Scenario, target: boolean) {
  const spots = target ? range(s.targetSpotLow, s.targetSpotHigh) : range(s.stopSpotLow, s.stopSpotHigh);
  const hours = target ? s.targetElapsedHours : s.stopElapsedHours;
  const ivChange = (target ? s.targetIvChangePp : s.stopIvChangePp) ?? 0;
  return { spots, hours, ivChange, iv: s.currentIvPct + ivChange };
}
type Leg = ReturnType<typeof legFor>;

function rawAt(s: Scenario, leg: Leg, spot: number) {
  return priceInr(s, pricing(s, spot, leg.iv, s.remainingHours - leg.hours));
}

function greekComparison(s: Scenario, entry: Range, premiums: Range, leg: Leg, calibratedRange: Range, fixed?: Greeks) {
  const estimates: number[] = [];
  const differences: number[] = [];
  let materialDivergence = false;
  for (const entrySpot of samples(entry)) {
    const entryInput = pricing(s, entrySpot, s.currentIvPct, s.remainingHours);
    const modelEntry = priceInr(s, entryInput);
    const g = fixed ?? blackScholesGreeks(entryInput);
    const move = range(leg.spots.low - entrySpot, leg.spots.high - entrySpot);
    const moves = [...samples(move, 8), ...quadraticPoints(move, g.delta, g.gamma)];
    for (const moveUsd of moves) {
      const spot = Math.min(leg.spots.high, Math.max(leg.spots.low, entrySpot + moveUsd));
      const raw = rawAt(s, leg, spot);
      for (const premium of endpoints(premiums)) {
        const estimate = greekPrice(s, premium, g, moveUsd, leg);
        const calibrated = calibratedPrice(raw, premium, modelEntry);
        const difference = finite(calibrated - estimate, 'Model versus Greek difference');
        estimates.push(estimate);
        differences.push(difference);
        if (calibrated > 0 ? Math.abs(difference) > calibrated * 0.25 : Math.abs(difference) >= 0.01) {
          materialDivergence = true;
        }
      }
    }
  }
  let premium: ClassifiedRange = { ...extent(estimates, 'Greek premium'), kind: 'sampled' };
  if (fixed || entry.low === entry.high) {
    const g = fixed ?? blackScholesGreeks(pricing(s, entry.low, s.currentIvPct, s.remainingHours));
    const move = range(leg.spots.low - entry.high, leg.spots.high - entry.low);
    const prices = quadraticPoints(move, g.delta, g.gamma).flatMap(change =>
      endpoints(premiums).map(p => greekPrice(s, p, g, change, leg)));
    premium = { ...extent(prices, 'Greek premium'), kind: 'bound' };
  }
  const scalar = entry.low === entry.high && leg.spots.low === leg.spots.high && premiums.low === premiums.high;
  const difference: ClassifiedRange = { ...extent(differences, 'Model versus Greek difference'), kind: scalar ? 'bound' : 'sampled' };
  const differenceOuter: ClassifiedRange | null = premium.kind === 'bound' && !scalar ? {
    ...extent([calibratedRange.low - premium.high, calibratedRange.high - premium.low], 'Model versus Greek outer bounds'),
    kind: 'outer',
  } : null;
  return { premium, difference, differenceOuter, materialDivergence, invalidPremium: premium.low < 0 };
}

function exitRange(s: Scenario, entry: Range, premiums: Range, leg: Leg, manual?: Greeks) {
  const entryModels = endpoints(entry).map(spot => priceInr(s, pricing(s, spot, s.currentIvPct, s.remainingHours)));
  const rawPrices = endpoints(leg.spots).map(spot => rawAt(s, leg, spot));
  const corners = rawPrices.flatMap(raw => entryModels.flatMap(modelEntry => endpoints(premiums).map(premium => {
    const calibrated = calibratedPrice(raw, premium, modelEntry);
    const simulated = simulatedExit(calibrated, s);
    return { calibrated, simulated, ...cashFlows(premium, simulated, s) };
  })));
  const bounds = (key: 'calibrated' | 'simulated' | 'gross' | 'net' | 'fees' | 'entryFee' | 'exitFee') =>
    extent(corners.map(point => point[key]), key);
  const roi = corners.every(point => point.roi !== null)
    ? extent(corners.map(point => point.roi!), 'Net ROI') : null;
  const calibrated = bounds('calibrated');
  const modelGreeks = greekComparison(s, entry, premiums, leg, calibrated);
  const observedGreeks = manual ? greekComparison(s, entry, premiums, leg, calibrated, manual) : null;
  const gross = bounds('gross');
  const net = bounds('net');
  const perBtc = (pnl: Range, label: string) => range(finite(pnl.low / s.exposureBtc, label), finite(pnl.high / s.exposureBtc, label));
  return {
    raw: extent(rawPrices, 'Raw exit premium'), calibrated, simulated: bounds('simulated'),
    gross, net, roi, fees: bounds('fees'), entryFee: bounds('entryFee'), exitFee: bounds('exitFee'),
    grossPerBtc: perBtc(gross, 'Gross P&L per BTC'), netPerBtc: perBtc(net, 'Net P&L per BTC'),
    totalGross: scale(gross, s.quantity, 'Total gross P&L'), totalNet: scale(net, s.quantity, 'Total net P&L'),
    totalFees: scale(bounds('fees'), s.quantity, 'Total fees'),
    simulatedTotal: scale(bounds('simulated'), s.quantity * s.exposureBtc, 'Total simulated premium'),
    modelGreeks, observedGreeks, selectedGreeks: s.greekMode === 'manual' ? observedGreeks! : modelGreeks, iv: leg.iv,
  };
}

function rewardRisk(s: Scenario, entry: Range, premiums: Range, tpLeg: Leg, slLeg: Leg, tp: Range, sl: Range): ClassifiedRange | null {
  if (tp.low <= 0 || sl.high >= 0) return null;
  const ratios: number[] = [];
  const tpPrices = endpoints(tpLeg.spots).map(spot => rawAt(s, tpLeg, spot));
  const slPrices = endpoints(slLeg.spots).map(spot => rawAt(s, slLeg, spot));
  // Both legs' net P&L move in the same direction as either shared input
  // varies. Where TP > 0 and SL < 0 throughout, the ratio is monotonic too.
  for (const spot of endpoints(entry)) {
    const entryModel = priceInr(s, pricing(s, spot, s.currentIvPct, s.remainingHours));
    for (const premium of endpoints(premiums)) {
      const net = (raw: number) => cashFlows(premium, simulatedExit(calibratedPrice(raw, premium, entryModel), s), s).net;
      for (const tpRaw of tpPrices) for (const slRaw of slPrices) {
        const reward = net(tpRaw), loss = -net(slRaw);
        if (reward > 0 && loss > 0) ratios.push(reward / loss);
      }
    }
  }
  if (!ratios.length || !ratios.every(Number.isFinite)) return null;
  return { ...extent(ratios, 'Reward/risk'), kind: 'bound' };
}

export function calculateDashboard(s: Scenario) {
  const errors = scenarioErrors(s);
  if (errors.length) throw new RangeError(errors[0]);
  const totalExposure = finite(s.quantity * s.exposureBtc, 'Total BTC exposure');
  const divisor = s.premiumMode === 'position' ? s.premiumReferenceBtc : 1;
  const premiums = range(finite(s.entryPremiumLow / divisor, 'Normalised entry premium'),
    finite(s.entryPremiumHigh / divisor, 'Normalised entry premium'));
  const entry = range(s.spotLow, s.spotHigh);
  const midpoint = s.spotLow + (s.spotHigh - s.spotLow) / 2;
  const midpointInput = pricing(s, midpoint, s.currentIvPct, s.remainingHours);
  const expected = calculateExpectedMove(midpoint, s.atmIvPct, s.expectedHours);
  for (const band of expected.bands) finite(band.upper, 'Expected move band');

  const tpLeg = legFor(s, true), slLeg = legFor(s, false);
  // Keep the manual comparison available in both modes once a valid basis exists.
  const usableManual = (s.greekBasis === 'perBtc' || s.greekReferenceBtc > 0) && Object.values(s.manualGreeks).every(Number.isFinite);
  const manual = usableManual && (s.greekMode === 'manual' || Object.values(s.manualGreeks).some(value => value !== 0))
    ? normalizedManualGreeks(s) : undefined;
  const tp = exitRange(s, entry, premiums, tpLeg, manual);
  const sl = exitRange(s, entry, premiums, slLeg, manual);
  const entryCash = extent(endpoints(premiums).map(p => entryCashPerContract(p, s)), 'Entry cash');
  const riskBudget = finite(s.accountCapital * (s.maxRiskPct / 100), 'Risk budget');
  const stopLoss = range(Math.max(0, -sl.net.high), Math.max(0, -sl.net.low));
  const maxRiskContracts = stopLoss.high > 0 ? affordableLots(riskBudget, stopLoss.high, s.lotSize) : null;
  const maxCapitalContracts = entryCash.high > 0 ? affordableLots(s.accountCapital, entryCash.high, s.lotSize) : null;
  const sizedContracts = maxRiskContracts === null ? null : Math.min(maxRiskContracts, maxCapitalContracts ?? maxRiskContracts);
  const stopFactor = 1 - s.premiumStopPct / 100;
  const premiumStop = scale(premiums, stopFactor, 'Premium stop trigger');
  const premiumStopLoss = extent(endpoints(premiums).map(p => Math.max(0, -cashFlows(p, simulatedExit(p * stopFactor, s), s).net)), 'Premium stop loss');
  const rr = rewardRisk(s, entry, premiums, tpLeg, slLeg, tp.net, sl.net);
  const modelEntry = extent(endpoints(entry).map(spot => priceInr(s, pricing(s, spot, s.currentIvPct, s.remainingHours))), 'Entry model premium');
  return {
    expected, midpoint, tp, sl, totalExposure, premiums,
    totalEntryPremium: scale(premiums, totalExposure, 'Total observed premium'),
    modelEntry, modelGreeks: blackScholesGreeks(midpointInput), manualGreeks: manual,
    riskBudget, stopLoss, totalStopLoss: scale(stopLoss, s.quantity, 'Total BTC stop loss'),
    premiumStop, premiumStopLoss, totalPremiumStopLoss: scale(premiumStopLoss, s.quantity, 'Total premium stop loss'),
    maxLossPerContract: entryCash, totalMaxLoss: scale(entryCash, s.quantity, 'Total maximum premium risk'),
    maxRiskContracts, maxCapitalContracts, sizedContracts, rr,
  };
}
export type Dashboard = ReturnType<typeof calculateDashboard>;
