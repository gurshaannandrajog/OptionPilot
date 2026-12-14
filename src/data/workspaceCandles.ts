import { combineCandleValues } from './aggregation';
import { dayMs, minuteMs, utcDurations, utcOffset } from './contracts';
import type { CandleValues } from './contracts';

const historyStartMs = Date.UTC(2026, 0, 1);
export const workspaceFixtureCutoffMs = historyStartMs + 6 * dayMs + 8 * 60 * minuteMs;
const sharedMinutes = (workspaceFixtureCutoffMs - historyStartMs) / minuteMs;
const nativeCount = 240;
const coherentDurations = [minuteMs, 3 * minuteMs, 5 * minuteMs, 15 * minuteMs, 30 * minuteMs, 60 * minuteMs];

interface FixtureCandle extends CandleValues {
  readonly startMs: number;
  readonly endMs: number;
}

function fixtureBar(startMs: number, durationMs: number, index: number): FixtureCandle {
  const phase = Math.log2(durationMs / minuteMs);
  const price = (i: number) => 94_100 + 850 * Math.sin(i / 23 + phase) + 470 * Math.sin(i / 7.1)
    + 180 * Math.sin(i * 1.42) + (i % 920) * 1.7;
  const open = price(index - 1);
  const close = price(index);
  const high = Math.max(open, close) + 26 + 32 * Math.abs(Math.sin(index * 0.43));
  const low = Math.min(open, close) - 21 - 27 * Math.abs(Math.cos(index * 0.37));
  const tradeSize = 0.15 + (index % 11) * 0.035;
  return {
    startMs, endMs: startMs + durationMs, open, high, low, close, baseVolume: 4 * tradeSize,
    quoteVolume: tradeSize * (open + high + low + close), takerBuyBaseVolume: 2 * tradeSize, tradeCount: 4,
  };
}

function fromMinutes(durationMs: number, maximum: number): FixtureCandle[] {
  const minutes = durationMs / minuteMs;
  const end = Math.floor(sharedMinutes / minutes) * minutes;
  const begin = Math.max(0, end - maximum * minutes);
  const candles: FixtureCandle[] = [];
  for (let offset = begin; offset < end; offset += minutes) {
    const startMs = historyStartMs + offset * minuteMs;
    const parts = Array.from({ length: minutes }, (_, i) => fixtureBar(startMs + i * minuteMs, minuteMs, offset + i));
    const values = combineCandleValues(parts);
    if (!values) throw new Error('invalid-synthetic-rollup');
    candles.push({ ...values, startMs, endMs: startMs + durationMs });
  }
  return candles;
}

export function workspaceCandles(durationMs: number, maximum = 1_000) {
  if (!utcDurations.includes(durationMs) || !Number.isInteger(maximum) || maximum < 1 || maximum > 1_000) {
    throw new Error('unsupported-synthetic-history');
  }
  if (coherentDurations.includes(durationMs)) {
    return { candles: fromMinutes(durationMs, maximum), method: 'coherent-minute-history',
      stage: durationMs === minuteMs ? 'native' : 'aggregate' } as const;
  }
  const offset = utcOffset(durationMs);
  const end = Math.floor((workspaceFixtureCutoffMs - offset) / durationMs) * durationMs + offset;
  const count = Math.min(maximum, nativeCount);
  return { candles: Array.from({ length: count }, (_, index) => {
    const distance = count - index;
    return fixtureBar(end - distance * durationMs, durationMs, nativeCount - distance);
  }), method: 'independent-native-history', stage: 'native' } as const;
}
