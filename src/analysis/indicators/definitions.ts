export type Request =
  | { readonly id: 'SMA' | 'EMA' | 'RSI' | 'DMI' | 'ATR'; readonly period: number }
  | { readonly id: 'MACD'; readonly fast: number; readonly slow: number; readonly signal: number }
  | { readonly id: 'Bollinger Bands'; readonly period: number; readonly multiplier: number }
  | { readonly id: 'Stochastic RSI'; readonly rsi: number; readonly stochastic: number; readonly k: number; readonly d: number }
  | { readonly id: 'Volume' | 'VWAP' }
  | { readonly id: 'OBV'; readonly anchorMs: number };

export type IndicatorId = Request['id'];

export type Reason =
  | 'warm-up' | 'gap' | 'missing-input' | 'zero-denominator' | 'incomplete-anchor'
  | 'invalid-parameters' | 'insufficient-history' | 'unsupported-interval' | 'ineligible-input'
  | 'permission-denied' | 'truncated-input' | 'nonfinite';

export type Numeric = number | Reason;
export type Columns = Record<string, Numeric[]>;

export const definitions = {
  SMA: { code: 'TI01', method: 'Trailing arithmetic mean', unit: 'price', channels: ['SMA'], inputs: ['close'] },
  EMA: { code: 'TI02', method: 'EMA with SMA seed', unit: 'price', channels: ['EMA'], inputs: ['close'] },
  RSI: { code: 'TI03', method: 'Wilder RSI', unit: 'ratio', channels: ['RSI'], inputs: ['close'] },
  MACD: { code: 'TI04', method: 'Independent SMA-seeded EMAs', unit: 'price', channels: ['MACD', 'Signal', 'Histogram'], inputs: ['close'] },
  DMI: { code: 'TI06', method: 'Wilder DMI and ADX (TI07)', unit: 'ratio', channels: ['+DI', '−DI', 'ADX'], inputs: ['high', 'low', 'close'] },
  ATR: { code: 'TI08', method: 'Wilder ATR with previous close', unit: 'price', channels: ['ATR'], inputs: ['high', 'low', 'close'] },
  'Bollinger Bands': { code: 'TI09', method: 'Bollinger Bands (population variance)', unit: 'price',
    channels: ['Middle', 'Upper', 'Lower'], inputs: ['close'] },
  'Stochastic RSI': { code: 'TI12', method: 'Wilder RSI with trailing range and SMA smoothing', unit: 'ratio',
    channels: ['%K', '%D'], inputs: ['close'] },
  Volume: { code: 'VF01', method: 'Candle base volume', unit: 'base', channels: ['Volume'], inputs: ['baseVolume'] },
  OBV: { code: 'TI05', method: 'On-balance volume (source anchor)', unit: 'base', channels: ['OBV'], inputs: ['close', 'baseVolume'] },
  VWAP: { code: 'TI10', method: 'Candle VWAP (HLC3 approximation, UTC day)', unit: 'price',
    channels: ['VWAP'], inputs: ['high', 'low', 'close', 'baseVolume'] },
} as const;

export const methodologyVersion = 'OP-AES-TI-v0.1';

export const lengthIn = (value: unknown, min = 2): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= 500;
