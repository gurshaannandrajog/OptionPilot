import type { IndicatorId } from './chartConfig';
import type { Metric } from './registry';
import { defaultPreferences } from './userPreferences';
import type { GeneralPreferences } from './userPreferences';

export type FormatUnit = 'price' | 'currency' | 'quantity' | 'count' | 'percent' | 'ratio' | 'oscillator' | 'index';
export interface FinancialUnit { kind: FormatUnit; code?: string; precision?: number }
type DisplaySettings = Pick<GeneralPreferences, 'region' | 'numberStyle'>;
const precisionByKind: Record<FormatUnit, number> = {
  price: 2, currency: 2, quantity: 8, count: 0, percent: 6, ratio: 8, oscillator: 2, index: 2,
};

export function metricUnit(metric: Pick<Metric, 'id' | 'unit' | 'study'>): FinancialUnit {
  if (metric.study) return indicatorUnit(metric.study);
  if (metric.unit === '%') return { kind: 'percent' };
  if (metric.id === 'eth-btc') return { kind: 'ratio', precision: 8 };
  if (metric.unit === 'USD' || metric.unit === 'INR') return { kind: 'price', code: metric.unit };
  if (metric.unit === 'BTC') return { kind: 'quantity', code: 'BTC' };
  return { kind: 'index' };
}

const oscillator = new Set<IndicatorId>(['RSI', 'DMI', 'Stochastic RSI']);
const quantities = new Set<IndicatorId>(['Volume', 'OBV', 'Spot CVD', 'Futures CVD']);
export function indicatorUnit(id: IndicatorId): FinancialUnit {
  if (oscillator.has(id)) return { kind: 'oscillator' };
  if (quantities.has(id)) return { kind: 'quantity', code: 'BTC', precision: 4 };
  if (id === 'Funding') return { kind: 'percent' };
  return { kind: 'price', code: 'USD', precision: id === 'MACD' || id === 'ATR' ? 4 : 2 };
}

export function makeFinancialFormat(settings: DisplaySettings = defaultPreferences.general) {
  const locale = settings.numberStyle === 'indian' ? 'en-IN' : 'en-US';
  const numberingSystem = new Intl.NumberFormat(settings.region).resolvedOptions().numberingSystem;
  const formatters = new Map<string, Intl.NumberFormat>();
  return (value: number | null, unit: FinancialUnit, options: { exact?: boolean; compact?: boolean; signed?: boolean; showUnit?: boolean } = {}) => {
    if (value === null || !Number.isFinite(value)) return '—';
    const compact = !!options.compact && !options.exact && Math.abs(value) >= 10_000;
    const crores = compact && settings.numberStyle === 'indian' && Math.abs(value) >= 10_000_000;
    const compactNotation = compact && !crores;
    const digits = compact ? 2 : unit.precision ?? precisionByKind[unit.kind];
    const currency = options.showUnit && unit.kind === 'currency' && unit.code;
    const key = [digits, compactNotation, options.exact, options.signed, currency].join(':');
    let formatter = formatters.get(key);
    if (!formatter) {
      formatter = new Intl.NumberFormat(locale, {
        numberingSystem, maximumFractionDigits: digits, signDisplay: options.signed ? 'exceptZero' : 'auto',
        ...(options.exact ? { maximumSignificantDigits: 16 } : {}),
        ...(compactNotation ? { notation: 'compact' } : {}),
        ...(currency ? { style: 'currency', currency } : {}),
      });
      formatters.set(key, formatter);
    }
    const amount = crores ? value / 10_000_000 : Object.is(value, -0) ? 0 : value;
    const rendered = formatter.format(amount) + (crores ? ' Cr' : '');
    return rendered + (options.showUnit ? unit.kind === 'percent' ? '%' : unit.code && !currency ? ' ' + unit.code : '' : '');
  };
}

export function chartNumberFormat(format: ReturnType<typeof makeFinancialFormat>, unit: FinancialUnit) {
  const minMove = 10 ** -(unit.precision ?? precisionByKind[unit.kind]);
  return { type: 'custom' as const, minMove,
    formatter: (value: number) => format(value, unit, { compact: unit.kind === 'quantity' || unit.kind === 'count', showUnit: unit.kind === 'percent' }) };
}
