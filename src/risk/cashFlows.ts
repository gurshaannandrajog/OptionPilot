import type { Scenario } from '../domain/types';
import { finite } from './ranges';

export function sideFee(transactionValue: number, quantity: number, rate: number, fixedPerContract: number): number {
  return finite(transactionValue * rate + quantity * fixedPerContract, 'Fee');
}

export function entryCashPerContract(premiumPerBtc: number, s: Scenario): number {
  const value = finite(premiumPerBtc * s.exposureBtc, 'Entry premium transaction value');
  return finite(value + sideFee(value, 1, (s.feePctPerSide ?? 0) / 100, s.fixedFeePerSide ?? 0), 'Entry cash requirement');
}

export function cashFlows(entryPerBtc: number, exitPerBtc: number, s: Scenario, quantity = 1) {
  const exposure = finite(s.exposureBtc * quantity, 'Exposure');
  const entryValue = finite(entryPerBtc * exposure, 'Entry premium transaction value');
  const exitValue = finite(exitPerBtc * exposure, 'Exit premium transaction value');
  const rate = (s.feePctPerSide ?? 0) / 100;
  const fixed = s.fixedFeePerSide ?? 0;
  const entryFee = sideFee(entryValue, quantity, rate, fixed);
  const exitFee = sideFee(exitValue, quantity, rate, fixed);
  const entryCash = finite(entryValue + entryFee, 'Entry cash requirement');
  const gross = finite(exitValue - entryValue, 'Gross P&L');
  const fees = finite(entryFee + exitFee, 'Total fees');
  const net = finite(gross - fees, 'Net P&L');
  const roi = entryCash > 0 ? finite((net / entryCash) * 100, 'Net ROI') : null;
  return { entryCash, entryFee, exitFee, gross, fees, net, roi };
}

export function simulatedExit(calibrated: number, s: Scenario): number {
  const adjustment = finite((s.spread ?? 0) + (s.slippage ?? 0), 'Spread and slippage');
  return Math.max(0, calibrated - adjustment);
}
