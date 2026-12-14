export const timeframes = ['1m', '3m', '5m', '15m', '30m', '1h', '4h', '1D', '1W'] as const;
export const chartTypes = ['candlestick', 'line', 'area'] as const;
export const scales = ['regular', 'logarithmic', 'percentage'] as const;
export const overlayIds = ['SMA', 'EMA', 'VWAP', 'Bollinger Bands'] as const;
export const indicatorIds = ['Volume', 'RSI', 'MACD', 'OBV', 'Spot CVD', 'Futures CVD', 'DMI', 'ATR', 'Stochastic RSI', 'Open interest', 'Funding'] as const;
export type IndicatorId = typeof indicatorIds[number];
export const colors = ['Blue', 'Green', 'Red', 'Amber', 'Violet', 'Teal'] as const;
export type ChartColor = typeof colors[number];

const metricGraphs: Partial<Record<IndicatorId, string>> = {
  Volume: 'volume', 'Spot CVD': 'spot-cvd', 'Futures CVD': 'futures-cvd', 'Open interest': 'oi', Funding: 'funding',
};
export const indicatorGraphId = (id: IndicatorId) => metricGraphs[id] ?? 'indicator:' + id.toLowerCase().replaceAll(' ', '-');

export interface IndicatorParameters {
  period: number;
  slow?: number;
  signal?: number;
  stochastic?: number;
  k?: number;
  d?: number;
}

export interface Indicator extends IndicatorParameters {
  id: IndicatorId;
  visible: boolean;
  color: ChartColor;
  height: 'compact' | 'normal' | 'large';
}

export interface Overlay {
  id: typeof overlayIds[number];
  color: ChartColor;
  visible: boolean;
  period?: number;
  multiplier?: number;
}

export interface ChartConfig {
  type: typeof chartTypes[number];
  timeframe: typeof timeframes[number];
  indicators: Indicator[];
  overlays: Overlay[];
  levels: { price: number; label: string }[];
  scale: typeof scales[number];
  grid: boolean;
  crosshair: boolean;
  study?: IndicatorParameters & Pick<Indicator, 'color'>;
}

export type ChartChange = (current: ChartConfig) => ChartConfig | undefined;
export type ChartChangeIntent = 'settings' | 'timeframe' | 'load' | 'reset';

export const makeIndicator = (id: IndicatorId): Indicator => ({
  id, visible: true, period: id === 'MACD' ? 12 : 14, color: colors[indicatorIds.indexOf(id) % colors.length], height: 'normal',
});

export function defaultChart(id: string, timeframe: string): ChartConfig {
  const study = id.startsWith('indicator:') ? indicatorIds.find(indicator => indicatorGraphId(indicator) === id) : undefined;
  const defaults = study ? makeIndicator(study) : undefined;
  return {
    type: id === 'price' ? 'candlestick' : 'line',
    timeframe: timeframes.find(value => value === timeframe) ?? '1h',
    indicators: id === 'price' ? indicatorIds.slice(0, 6).map(makeIndicator) : [],
    overlays: [], levels: [], scale: 'regular', grid: true, crosshair: true,
    ...(defaults && { study: { period: defaults.period, color: defaults.color } }),
  };
}
