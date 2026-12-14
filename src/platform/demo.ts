import type { ChartConfig, IndicatorId } from './chartConfig';

const seconds: Record<ChartConfig['timeframe'], number> = {
  '1m': 60, '3m': 180, '5m': 300, '15m': 900, '30m': 1800, '1h': 3600, '4h': 14400, '1D': 86400, '1W': 604800,
};
export const demoEndMs = Date.UTC(2026, 0, 1, 12);
export const demoDurationMs = (timeframe: ChartConfig['timeframe']) => seconds[timeframe] * 1000;
const fullDate = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
const shortDate = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric' });
const shortTime = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function displayDate(timestampMs: number, format: 'full' | 'date' | 'time' = 'full') {
  return (format === 'full' ? fullDate : format === 'date' ? shortDate : shortTime).format(timestampMs);
}

const baselines: Record<string, number> = {
  price: 94120, oi: 29.8e9, funding: 0.018, 'spot-cvd': 1420, 'futures-cvd': -860,
  liquidations: 62e6, iv: 48.5, 'etf-flow': 124e6, volume: 32400,
  'max-pain': 92000, 'strike-oi': 840e6, expected: 2100, spread: 450, 'iv-term': 49,
  'etf-in': 155e6, 'etf-out': 31e6, 'etf-cumulative': 3.7e9, drawdown: -17,
  inflation: 2.7, yields: 4.3, dollar: 103.5, rates: 4.25,
  eth: 3275, 'eth-btc': 0.0348, gold: 2680, silver: 31.4, oil: 73.5, ndx: 21540, spx: 5965,
  nvda: 139.8, dxy: 103.5, vix: 17.25, us2y: 4.12, us10y: 4.31,
};

const wave = (i: number) => Math.sin(i * 0.208) * 0.36 + Math.sin(i * 0.063) * 0.64 + Math.sin(i * 1.57) * 0.12;
export const demoTimes = (timeframe: ChartConfig['timeframe']) =>
  Array.from({ length: 110 }, (_, index) => demoEndMs - (109 - index) * demoDurationMs(timeframe));

export function demoSeries(metricId: string, timeframe: ChartConfig['timeframe']) {
  if (!Object.hasOwn(baselines, metricId)) return [];
  const base = baselines[metricId];
  if (base === undefined) return [];
  const step = seconds[timeframe];
  const offset = Object.keys(baselines).indexOf(metricId) * 6;
  const movement = Math.abs(base) * (metricId === 'price' ? 0.07 : 0.19);
  return demoTimes(timeframe).map((timeMs, i) => {
    const index = i + offset + Math.log2(step);
    const close = base + (wave(index) + (i - 80) / 230) * movement;
    const open = base + (wave(index - 1) + (i - 81) / 230) * movement;
    const wick = (0.025 + Math.abs(Math.sin(index * 2.646)) * 0.08) * movement;
    return {
      timeMs, open, close,
      high: Math.max(open, close) + wick,
      low: Math.min(open, close) - wick,
    };
  });
}

const indicatorBaselines: Record<IndicatorId, { name: string; base: number; span: number }[]> = {
  Volume: [{ name: 'Volume', base: 600, span: 420 }],
  RSI: [{ name: 'RSI', base: 51, span: 29 }],
  MACD: [{ name: 'MACD', base: 0, span: 175 }, { name: 'Signal', base: 0, span: 130 }, { name: 'Histogram', base: 0, span: 45 }],
  OBV: [{ name: 'OBV', base: 8000, span: 1800 }],
  'Spot CVD': [{ name: 'Spot CVD', base: 740, span: 260 }],
  'Futures CVD': [{ name: 'Futures CVD', base: -520, span: 390 }],
  DMI: [{ name: '+DI', base: 27, span: 14 }, { name: '−DI', base: 23, span: 15 }, { name: 'ADX', base: 32, span: 8 }],
  ATR: [{ name: 'ATR', base: 1270, span: 300 }],
  'Stochastic RSI': [{ name: '%K', base: 52, span: 35 }, { name: '%D', base: 49, span: 28 }],
  'Open interest': [{ name: 'Open interest', base: 29.8e9, span: 2.6e9 }],
  Funding: [{ name: 'Funding', base: 0.02, span: 0.009 }],
};

export function hasIndicatorFixture(id: IndicatorId, period: number) {
  return id === 'MACD' ? period === 12 : period === 14 || ((id === 'RSI' || id === 'DMI') && period === 7);
}

export function indicatorFixture(id: IndicatorId, period: number, times: readonly number[]) {
  if (!hasIndicatorFixture(id, period)) return [];
  return indicatorBaselines[id].map(({ name, base, span }, channel) => ({
    name,
    values: times.map((timeMs, i) => ({ timeMs, value: base + span * wave(i * (14 / period) + channel * 11 + id.length) })),
  }));
}

export const demoQualitative: Record<string, { value: string; description: string }> = {
  bias: { value: 'Mixed', description: 'Example display state for conflicting timeframes.' },
  regime: { value: 'Range', description: 'Example regime label for the overview.' },
  news: { value: '1 sample headline', description: 'Example headline: Market desks review upcoming Bitcoin options expiry. This is fictional and has no publisher or original link.' },
  catalysts: { value: '1 sample event', description: 'Example upcoming event: Scheduled economic data release. This example has no live calendar entry.' },
  expiry: { value: 'Sample expiry', description: 'Example weekly option expiry. Calendar integration is planned.' },
  freshness: { value: 'Demo fixture', description: 'Synthetic observation supplied locally for interface review.' },
};
