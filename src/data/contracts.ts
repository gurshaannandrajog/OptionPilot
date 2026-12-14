export type Origin = 'synthetic' | 'manual' | 'provider' | 'derived';
export type Measurement = 'observed' | 'derived' | 'estimated';
export type Finality = 'preliminary' | 'final' | 'revised';
export type QualityFlag = 'synthetic' | 'unverified' | 'availability-unknown' | 'source-estimate';

export const purposes = [
  'acquire', 'internalResearch', 'retain', 'publicDisplay', 'commercialUse',
  'derivedCalculation', 'derivedDistribution', 'export',
] as const;
export type Purpose = typeof purposes[number];

export interface Dataset {
  readonly id: string;
  readonly providerId: string | null;
  readonly sourceId: string;
  readonly termsRevision: string;
  readonly origin: Origin;
  readonly rights: {
    readonly status: 'approved' | 'unknown' | 'review-required';
    readonly allowed: readonly Purpose[];
    readonly expiresAtMs: number | null;
  };
}

export interface Asset {
  readonly id: string;
  readonly type: 'crypto' | 'currency' | 'equity' | 'commodity' | 'index';
  readonly code: string;
  readonly name: string;
}

export interface Instrument {
  readonly venueId: string;
  readonly market: 'spot' | 'perpetual' | 'future' | 'option' | 'equity';
  readonly listingId: string;
  readonly baseAssetId: string;
  readonly quoteAssetId: string;
  readonly settlementAssetId: string;
  readonly contract: 'cash' | 'linear' | 'inverse' | 'other';
  readonly expiryMs: number | null;
  readonly strike: number | null;
  readonly optionSide: 'call' | 'put' | null;
  readonly priceBounds: 'positive' | 'nonnegative' | 'signed';
  readonly contractMetadata?: {
    readonly version: string;
    readonly tickSize?: number;
    readonly lotSize?: number;
    readonly multiplier?: { readonly value: number; readonly assetId: string };
  };
}

export type Subject =
  | { readonly kind: 'instrument' | 'asset' | 'macro'; readonly id: string }
  | { readonly kind: 'aggregate'; readonly id: string };

export type Unit =
  | { readonly kind: 'price'; readonly quoteAssetId: string; readonly per: 'base' | 'contract';
      readonly denominatorId: string }
  | { readonly kind: 'quantity'; readonly basis: 'base' | 'quote' | 'contracts'; readonly referenceId: string }
  | { readonly kind: 'decimal'; readonly basis: 'return' }
  | { readonly kind: 'decimal'; readonly basis: 'funding'; readonly durationMs: number }
  | { readonly kind: 'decimal'; readonly basis: 'iv'; readonly yearBasisDays: number }
  | { readonly kind: 'count' | 'indexPoints' };

export type Interval =
  | { readonly kind: 'utc'; readonly durationMs: number; readonly stage: 'native' | 'aggregate' }
  | { readonly kind: 'session'; readonly calendarId: string; readonly label: string };

export interface Metric {
  readonly id: string;
  readonly shape: Observation['kind'];
  readonly units: readonly Unit['kind'][];
  readonly subjects: readonly Subject['kind'][];
  readonly sign: 'instrument' | 'nonnegative' | 'signed';
  readonly timeBasis: 'event' | 'period';
  readonly freshness: { readonly basis: 'observation' | 'periodEnd' | 'availability'; readonly maxAgeMs: number } | null;
  readonly dependencies: {
    readonly required: readonly string[];
    readonly optional: readonly string[];
  };
  readonly instrumentMarkets?: readonly Instrument['market'][];
  readonly decimalBasis?: Extract<Unit, { kind: 'decimal' }>['basis'];
}

export interface SeriesDescriptor {
  readonly datasetId: string;
  readonly subject: Subject;
  readonly metricId: string;
  readonly interval: Interval | null;
  readonly unit: Unit;
  readonly method: string;
  readonly methodVersion: string;
  readonly parameters: Readonly<Record<string, string | number | boolean>>;
  readonly coverage?: string;
  readonly origin: Origin;
}

export interface Series extends SeriesDescriptor {
  readonly id: string;
}

export interface ObservationReference {
  readonly seriesId: string;
  readonly atMs: number;
  readonly eventId: string | null;
  readonly revisionId: string;
}

export interface ObservationMetadata {
  readonly seriesId: string;
  readonly datasetId: string;
  readonly origin: Origin;
  readonly measurement: Measurement;
  readonly availableAtMs: number | null;
  readonly ingestedAtMs: number;
  readonly ingestionSequence: number | null;
  readonly revision: { readonly id: string; readonly order: number | null };
  readonly finality: Finality;
  readonly quality: readonly QualityFlag[];
  readonly lineage: readonly ObservationReference[];
  readonly source: {
    readonly timeUnit: 'milliseconds' | 'seconds';
    readonly valueEncoding: 'canonical' | 'decimal-string' | 'percent-string';
  };
}

interface ObservationBase {
  readonly version: 1;
  readonly unit: Unit;
  readonly metadata: ObservationMetadata;
}

export interface Scalar extends ObservationBase {
  readonly kind: 'scalar';
  readonly value: number;
  readonly atMs: number;
  readonly eventId: string | null;
  readonly time:
    | { readonly basis: 'event' }
    | { readonly basis: 'period'; readonly startMs: number };
}

export interface CandleValues {
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  readonly baseVolume: number | null;
  readonly quoteVolume: number | null;
  readonly takerBuyBaseVolume: number | null;
  readonly tradeCount: number | null;
}

export interface Candle extends ObservationBase, CandleValues {
  readonly kind: 'candle';
  readonly startMs: number;
  readonly endMs: number;
  readonly interval: Interval;
  readonly closed: boolean;
}

export type Observation = Scalar | Candle;

export const minuteMs = 60_000;
export const dayMs = 24 * 60 * minuteMs;
export const weekMs = 7 * dayMs;
export const utcDurations: readonly number[] = [
  minuteMs, 3 * minuteMs, 5 * minuteMs, 15 * minuteMs, 30 * minuteMs, 60 * minuteMs, 240 * minuteMs, dayMs, weekMs,
];

export const observationTime = (observation: Observation) =>
  observation.kind === 'candle' ? observation.startMs : observation.atMs;

export function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && Math.abs(value) <= 8_640_000_000_000_000;
}

export function utcOffset(durationMs: number): number {
  // 1970-01-05 was the first Monday after the epoch.
  return durationMs === weekMs ? 4 * dayMs : 0;
}

export function isUtcBoundary(atMs: number, durationMs: number): boolean {
  return (atMs - utcOffset(durationMs)) % durationMs === 0;
}
