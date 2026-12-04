import { money, number } from '../utils/format';
import type { Range, RangeKind } from '../risk/ranges';
import type { Dashboard } from '../risk/calculator';
import type { Scenario } from '../domain/types';

const inr = (value: number) => money(value, 'INR');
export const formatRange = (range: Range, format = inr) =>
  range.low === range.high ? format(range.low) : `${format(range.low)} to ${format(range.high)}`;

const rangeLabel: Record<RangeKind, string> = {
  bound: 'Verified bounds', outer: 'Conservative outer bounds', sampled: 'Sampled estimate',
};

function comparison(result: Dashboard['tp']['modelGreeks'] | null, key: 'premium' | 'difference') {
  if (!result) return 'Unavailable';
  const value = result[key];
  const outer = key === 'difference' && result.differenceOuter;
  return `${formatRange(value)} · ${rangeLabel[value.kind]}${key === 'premium' && result.invalidPremium ? ' · Negative estimate is invalid' : ''}${outer ? ` · Outer bounds ${formatRange(outer)}` : ''}`;
}

export function CalculatorResults({ result, scenario }: { result: Dashboard; scenario: Scenario }) {
  const { tp, sl, expected } = result;
  const qty = (v: number | null, absent = 'Unavailable') => v === null ? absent : `${number(v, 12)} contracts`;
  const percent = (range: Range | null) => range ? formatRange(range, x => `${number(x, 4)}%`) : 'Unavailable';
  const ratio = (range: Range) => formatRange(range, x => `${number(x, 4)}×`);
  const warnings: string[] = [];
  if (scenario.remainingHours < 24 || scenario.remainingHours - Math.max(scenario.targetElapsedHours, scenario.stopElapsedHours) < 24) {
    warnings.push('Entry or an exit is within 24 hours of expiry. Greeks can change rapidly near expiry.');
  }
  if ([tp, sl].some(leg => leg.selectedGreeks.invalidPremium)) warnings.push('A Greek estimate is negative. That estimate is invalid as an option premium.');
  if ([tp, sl].some(leg => leg.selectedGreeks.materialDivergence)) warnings.push('The selected Greek estimate diverges at a sampled point by over 25%, or by at least ₹0.01 when the calibrated comparison is zero.');
  if (result.rr && result.rr.low < 1) warnings.push('The reward/risk lower bound is below 1×.');
  if (result.stopLoss.high > 0 && result.stopLoss.low === 0) warnings.push('The BTC stop range includes outcomes with no modeled loss. Sizing uses the worst modeled loss.');
  if (result.sizedContracts !== null && scenario.quantity > result.sizedContracts) warnings.push('Planned quantity exceeds the combined sizing limit.');
  if (scenario.expectedHours > scenario.remainingHours) warnings.push('The expected move horizon extends past the option expiry.');

  return <>
    <div className="result-cards">
      {[
        ['TP simulated premium · position', formatRange(tp.simulatedTotal)],
        ['SL simulated premium · position', formatRange(sl.simulatedTotal)],
        ['TP net P&L · position', formatRange(tp.totalNet)],
        ['SL net P&L · position', formatRange(sl.totalNet)],
      ].map(([label, value]) => <article key={label} className="result-card"><small>{label}</small><strong>{value}</strong></article>)}
    </div>
    <p className="caveat">Premium and cash results use INR. Spread and slippage are deducted from the exit quote before fees are calculated. Blank costs count as zero.</p>

    <details open><summary>Expected BTC move and terminal bands</summary>
      <p>Midpoint BTC entry {money(result.midpoint)} · {number(scenario.expectedHours, 6)} hours · ±{money(expected.move)}.
        Use ATM IV from a maturity appropriate to the horizon. The bands describe approximate terminal prices, not touch probabilities.</p>
      <ul className="metrics">{expected.bands.map(b => <li key={b.z}>
        <span>{b.z}σ ({b.probability})</span><strong>{formatRange({ low: b.lower, high: b.upper }, money)}</strong>
      </li>)}</ul>
    </details>

    <details open><summary>Risk and position sizing</summary>
      <ul className="metrics">
        <li><span>Planned BTC exposure</span><strong>{number(result.totalExposure, 12)} BTC</strong></li>
        <li><span>Observed entry premium / BTC</span><strong>{formatRange(result.premiums)}</strong></li>
        <li><span>Total observed entry premium</span><strong>{formatRange(result.totalEntryPremium)}</strong></li>
        <li><span>Risk budget</span><strong>{inr(result.riskBudget)}</strong></li>
        <li><span>Full premium at risk plus entry fees / contract</span><strong>{formatRange(result.maxLossPerContract)}</strong></li>
        <li><span>Full premium at risk plus entry fees · position</span><strong>{formatRange(result.totalMaxLoss)}</strong></li>
        <li><span>Premium stop trigger / BTC</span><strong>{formatRange(result.premiumStop)}</strong></li>
        <li><span>Premium stop modeled loss / contract</span><strong>{formatRange(result.premiumStopLoss)}</strong></li>
        <li><span>Premium stop modeled loss · position</span><strong>{formatRange(result.totalPremiumStopLoss)}</strong></li>
        <li><span>BTC stop modeled loss / contract</span><strong>{formatRange(result.stopLoss)}</strong></li>
        <li><span>BTC stop modeled loss · position</span><strong>{formatRange(result.totalStopLoss)}</strong></li>
        <li><span>Maximum quantity by entry cash</span><strong>{qty(result.maxCapitalContracts, 'No positive entry cash')}</strong></li>
        <li><span>Maximum quantity by BTC stop risk</span><strong>{qty(result.maxRiskContracts, 'No positive BTC stop loss')}</strong></li>
        <li><span>Combined permissible quantity</span><strong>{qty(result.sizedContracts)}</strong></li>
        <li><span>Reward/risk at shared entry inputs</span><strong>{result.rr ? `${ratio(result.rr)} · ${rangeLabel[result.rr.kind]}` : 'Unavailable'}</strong></li>
      </ul>
      <p>Capital uses the highest entry premium plus entry fees. Risk uses the worst modeled BTC stop loss.
        The premium stop is a separate hypothetical sale, with configured exit adjustments and fees. Actual fills may differ.</p>
      {!result.rr && <p>Reward/risk requires positive TP profit and negative SL P&L throughout the input ranges.</p>}
    </details>

    <details><summary>Premiums, fees, ROI and model checks</summary>
      <p>Selected Greek method: {scenario.greekMode === 'manual' ? 'Manual' : 'Black–Scholes'}.
        Raw entry model premium / BTC: {formatRange(result.modelEntry)}.
        Model Greeks below are evaluated at the USD entry midpoint.</p>
      <ul className="metrics">
        {([
          ['Delta', 'delta'], ['Gamma', 'gamma'], ['Vega / IV point', 'vegaPerIvPoint'], ['Theta / day', 'thetaPerDay'],
        ] as const).map(([label, key]) => <li key={key}><span>{label}</span>
          <strong>Model {number(result.modelGreeks[key], 10)}{result.manualGreeks && ` · Manual ${number(result.manualGreeks[key], 10)}`}</strong>
        </li>)}
      </ul>
      <div className="exit-grid">
        {([['Take profit', tp], ['Stop loss', sl]] as const).map(([label, leg]) => <section className="scenario-box" key={label}>
          <h3>{label}</h3>
          <ul className="metrics">
            <li><span>Assumed IV</span><strong>{number(leg.iv, 4)}%</strong></li>
            <li><span>Raw model premium / BTC</span><strong>{formatRange(leg.raw)}</strong></li>
            <li><span>Entry-calibrated premium / BTC</span><strong>{formatRange(leg.calibrated)}</strong></li>
            <li><span>Simulated premium / BTC</span><strong>{formatRange(leg.simulated)}</strong></li>
            <li><span>Model Greek premium / BTC</span><strong>{comparison(leg.modelGreeks, 'premium')}</strong></li>
            <li><span>Manual Greek premium / BTC</span><strong>{comparison(leg.observedGreeks, 'premium')}</strong></li>
            <li><span>Calibrated minus model Greek / BTC</span><strong>{comparison(leg.modelGreeks, 'difference')}</strong></li>
            <li><span>Calibrated minus manual Greek / BTC</span><strong>{comparison(leg.observedGreeks, 'difference')}</strong></li>
            <li><span>Gross P&L / contract</span><strong>{formatRange(leg.gross)}</strong></li>
            <li><span>Gross P&L / BTC</span><strong>{formatRange(leg.grossPerBtc)}</strong></li>
            <li><span>Gross P&L · position</span><strong>{formatRange(leg.totalGross)}</strong></li>
            <li><span>Entry fee / contract</span><strong>{formatRange(leg.entryFee)}</strong></li>
            <li><span>Exit fee / contract</span><strong>{formatRange(leg.exitFee)}</strong></li>
            <li><span>Total fees · position</span><strong>{formatRange(leg.totalFees)}</strong></li>
            <li><span>Net P&L / contract</span><strong>{formatRange(leg.net)}</strong></li>
            <li><span>Net P&L / BTC</span><strong>{formatRange(leg.netPerBtc)}</strong></li>
            <li><span>Net ROI</span><strong>{percent(leg.roi)}</strong></li>
          </ul>
        </section>)}
      </div>
      <p>Net ROI divides net P&L by entry premium plus entry fees. ROI is unavailable when that denominator can be zero.
        Verified bounds apply under the entered assumptions. Sampled estimates can miss extrema.</p>
    </details>
    {warnings.length > 0 && <aside className="warning-panel" aria-label="Scenario reliability"><strong>Scenario reliability</strong>
      <ul>{warnings.map(line => <li key={line}>{line}</li>)}</ul></aside>}
  </>;
}
