import type { Request } from '../analysis/indicators/definitions';
import type { IndicatorId, IndicatorParameters, Overlay } from './chartConfig';

type ParameterName = keyof IndicatorParameters;
type ParameterField = Readonly<{ key: ParameterName; label: string; value: number; minimum: number }>;

export function indicatorRequest(id: IndicatorId, settings: IndicatorParameters, anchorMs: number): Request | null {
  const { period, slow, signal, stochastic, k, d } = settings;
  switch (id) {
    case 'RSI':
    case 'DMI':
    case 'ATR': return { id, period };
    case 'MACD': return { id, fast: period, slow: slow ?? 26, signal: signal ?? 9 };
    case 'Stochastic RSI': return { id, rsi: period, stochastic: stochastic ?? period, k: k ?? 3, d: d ?? 3 };
    case 'Volume': return { id };
    case 'OBV': return { id, anchorMs };
    default: return null;
  }
}

export function overlayRequest(overlay: Overlay): Request {
  switch (overlay.id) {
    case 'VWAP': return { id: 'VWAP' };
    case 'Bollinger Bands': return { id: overlay.id, period: overlay.period ?? 20, multiplier: overlay.multiplier ?? 2 };
    default: return { id: overlay.id, period: overlay.period ?? 20 };
  }
}

export function indicatorFields(id: IndicatorId, settings: IndicatorParameters): readonly ParameterField[] {
  if (id === 'Volume' || id === 'OBV') return [];
  if (id === 'MACD') return [
    { key: 'period', label: 'Fast period', value: settings.period, minimum: 2 },
    { key: 'slow', label: 'Slow period', value: settings.slow ?? 26, minimum: 2 },
    { key: 'signal', label: 'Signal period', value: settings.signal ?? 9, minimum: 1 },
  ];
  if (id === 'Stochastic RSI') return [
    { key: 'period', label: 'RSI period', value: settings.period, minimum: 2 },
    { key: 'stochastic', label: 'Stochastic period', value: settings.stochastic ?? settings.period, minimum: 2 },
    { key: 'k', label: '%K smoothing', value: settings.k ?? 3, minimum: 1 },
    { key: 'd', label: '%D smoothing', value: settings.d ?? 3, minimum: 1 },
  ];
  return [{ key: 'period', label: 'Period', value: settings.period, minimum: ['RSI', 'DMI', 'ATR'].includes(id) ? 2 : 1 }];
}
