import { dayMs } from '../../data/contracts';
import type { Candle } from '../../data/contracts';
import type { Columns, Numeric, Request } from './definitions';

const finite = (value: number): Numeric => Number.isFinite(value) ? value : 'nonfinite';
const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value / values.length, 0);

function ratio(value: number): Numeric {
  return Number.isFinite(value) && value >= -1e-12 && value <= 1 + 1e-12
    ? Math.max(0, Math.min(1, value)) : 'nonfinite';
}

function rolling(values: readonly Numeric[], period: number, statistic: (window: number[]) => Numeric): Numeric[] {
  const window: number[] = [];
  return values.map(value => {
    if (typeof value !== 'number') {
      window.length = 0;
      return value;
    }
    window.push(value);
    if (window.length > period) window.shift();
    return window.length === period ? statistic(window) : 'warm-up';
  });
}

const sma = (values: readonly Numeric[], period: number) => rolling(values, period, window => finite(mean(window)));

function smooth(values: readonly Numeric[], period: number, weight: number): Numeric[] {
  const seeds: number[] = [];
  let previous: Numeric | undefined;
  return values.map(value => {
    if (typeof value !== 'number') {
      seeds.length = 0;
      previous = undefined;
      return value;
    }
    if (period === 1) return value;
    if (previous === undefined) {
      seeds.push(value);
      if (seeds.length < period) return 'warm-up';
      previous = finite(mean(seeds));
    } else if (typeof previous === 'number') {
      previous = finite(previous + weight * (value - previous));
    }
    return previous;
  });
}

const ema = (values: readonly Numeric[], period: number) => smooth(values, period, 2 / (period + 1));
const wilder = (values: readonly Numeric[], period: number) => smooth(values, period, 1 / period);

function combine(a: Numeric, b: Numeric, calculate: (left: number, right: number) => Numeric): Numeric {
  if (typeof a !== 'number') return a;
  return typeof b === 'number' ? calculate(a, b) : b;
}

function changes(values: readonly number[]): Numeric[] {
  return values.map((value, i) => i === 0 ? 'warm-up' : finite(value - values[i - 1]));
}

function rsi(values: readonly number[], period: number): Numeric[] {
  const delta = changes(values);
  const gains = wilder(delta.map(value => typeof value === 'number' ? Math.max(0, value) : value), period);
  const losses = wilder(delta.map(value => typeof value === 'number' ? Math.max(0, -value) : value), period);
  return gains.map((gain, i) => combine(gain, losses[i], (g, l) =>
    g === 0 && l === 0 ? 0.5 : Number.isFinite(g + l) ? ratio(g / (g + l)) : 'nonfinite'));
}

function trueRange(bars: readonly Candle[]): Numeric[] {
  return bars.map((bar, i) => i === 0 ? 'warm-up' : finite(Math.max(
    bar.high - bar.low, Math.abs(bar.high - bars[i - 1].close), Math.abs(bar.low - bars[i - 1].close),
  )));
}

function directional(bars: readonly Candle[], period: number): Columns {
  const range = wilder(trueRange(bars), period);
  const up = changes(bars.map(bar => bar.high));
  const down = changes(bars.map(bar => -bar.low));
  const plus = wilder(up.map((value, i) => combine(value, down[i], (u, d) => u > d && u > 0 ? u : 0)), period);
  const minus = wilder(down.map((value, i) => combine(value, up[i], (d, u) => d > u && d > 0 ? d : 0)), period);
  const di = (dm: Numeric, tr: Numeric) => combine(dm, tr, (d, t) => t === 0 ? 0 : ratio(d / t));
  const positive = plus.map((value, i) => di(value, range[i]));
  const negative = minus.map((value, i) => di(value, range[i]));
  const dx = positive.map((value, i) => combine(value, negative[i], (p, n) =>
    p + n === 0 ? 0 : ratio(Math.abs(p - n) / (p + n))));
  return { '+DI': positive, '−DI': negative, DX: dx, ADX: wilder(dx, period) };
}

function bands(values: readonly number[], period: number, multiplier: number): Columns {
  const middle = sma(values, period);
  const spread = rolling(values, period, window => {
    const center = mean(window);
    const variance = window.reduce((sum, value) => sum + (value - center) ** 2 / period, 0);
    return finite(multiplier * Math.sqrt(variance));
  });
  return { Middle: middle, Upper: middle.map((value, i) => combine(value, spread[i], (m, s) => finite(m + s))),
    Lower: middle.map((value, i) => combine(value, spread[i], (m, s) => finite(m - s))) };
}

function stoch(values: readonly number[], request: Extract<Request, { id: 'Stochastic RSI' }>): Columns {
  const raw = rolling(rsi(values, request.rsi), request.stochastic, window => {
    const min = Math.min(...window);
    const max = Math.max(...window);
    return max === min ? 'zero-denominator' : ratio((window[window.length - 1] - min) / (max - min));
  });
  const bounded = (value: Numeric) => typeof value === 'number' ? ratio(value) : value;
  const k = sma(raw, request.k).map(bounded);
  return { Raw: raw, '%K': k, '%D': sma(k, request.d).map(bounded) };
}

function obv(bars: readonly Candle[], anchorMs: number): Numeric[] {
  let total: Numeric = 'incomplete-anchor';
  return bars.map((bar, i) => {
    if (bar.startMs < anchorMs) return 'incomplete-anchor';
    if (bar.startMs === anchorMs) {
      total = bar.baseVolume === null ? 'missing-input' : 0;
      return total;
    }
    if (typeof total !== 'number') return total;
    const priorClose = bars[i - 1].close;
    const direction = bar.close > priorClose ? 1 : bar.close < priorClose ? -1 : 0;
    total = bar.baseVolume === null ? 'missing-input' : finite(total + direction * bar.baseVolume);
    return total;
  });
}

function vwap(bars: readonly Candle[]): Numeric[] {
  let anchor: number | undefined;
  let valid = false;
  let turnover = 0;
  let volume = 0;
  return bars.map(bar => {
    const day = Math.floor(bar.startMs / dayMs) * dayMs;
    if (day !== anchor) {
      anchor = day;
      valid = bar.startMs === day;
      turnover = 0;
      volume = 0;
    }
    if (!valid) return 'incomplete-anchor';
    if (bar.baseVolume === null) {
      valid = false;
      return 'missing-input';
    }
    const typical = bar.high / 3 + bar.low / 3 + bar.close / 3;
    turnover += typical * bar.baseVolume;
    volume += bar.baseVolume;
    if (!Number.isFinite(turnover) || !Number.isFinite(volume)) return 'nonfinite';
    return volume === 0 ? 'zero-denominator' : finite(turnover / volume);
  });
}

export function calculateSegment(bars: readonly Candle[], request: Request): Columns {
  const close = bars.map(bar => bar.close);
  switch (request.id) {
    case 'SMA': return { SMA: sma(close, request.period) };
    case 'EMA': return { EMA: ema(close, request.period) };
    case 'RSI': return { RSI: rsi(close, request.period) };
    case 'MACD': {
      const fast = ema(close, request.fast);
      const slow = ema(close, request.slow);
      const macd = fast.map((value, i) => combine(value, slow[i], (f, s) => finite(f - s)));
      const signal = ema(macd, request.signal);
      return { MACD: macd, Signal: signal, Histogram: macd.map((value, i) => combine(value, signal[i], (m, s) => finite(m - s))) };
    }
    case 'ATR': {
      const tr = trueRange(bars);
      return { TR: tr, ATR: wilder(tr, request.period) };
    }
    case 'DMI': return directional(bars, request.period);
    case 'Bollinger Bands': return bands(close, request.period, request.multiplier);
    case 'Stochastic RSI': return stoch(close, request);
    case 'Volume': return { Volume: bars.map(bar => bar.baseVolume ?? 'missing-input') };
    case 'OBV': return { OBV: obv(bars, request.anchorMs) };
    case 'VWAP': return { VWAP: vwap(bars) };
  }
}
