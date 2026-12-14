import { isTimestamp, purposes, utcDurations } from './contracts';
import type { Asset, Dataset, Instrument, Metric, Purpose, Series, SeriesDescriptor, Subject, Unit } from './contracts';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

export function isId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/.test(value);
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function positiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

// Descriptors and accepted observations contain only plain data.
export function freeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) freeze(child);
  }
  return value;
}

export function canonicalKey(value: unknown): string {
  return JSON.stringify(value, (_, entry: unknown) => isRecord(entry)
    ? Object.fromEntries(Object.keys(entry).sort().map(key => [key, entry[key]]))
    : entry);
}

export function matchesFields(value: unknown, expected: object): boolean {
  if (!isRecord(value)) return false;
  const fields = Object.entries(expected);
  return Object.keys(value).length === fields.length && fields.every(([key, item]) =>
    Object.hasOwn(value, key) && value[key] === item);
}

function register<T>(map: Map<string, T>, id: string, value: T): T {
  if (map.has(id)) throw new Error('duplicate-identity');
  const stored = freeze(structuredClone(value));
  map.set(id, stored);
  return stored;
}

type NamedEntity = { readonly id: string; readonly name: string };
type Aggregate = NamedEntity & { readonly constituents: readonly Subject[]; readonly coverage: string };

export class FeedRegistry {
  private readonly assets = new Map<string, Asset>();
  private readonly venues = new Map<string, NamedEntity>();
  private readonly providers = new Map<string, NamedEntity>();
  private readonly instruments = new Map<string, Instrument>();
  private readonly macros = new Map<string, NamedEntity>();
  private readonly aggregates = new Map<string, Aggregate>();
  private readonly symbols = new Map<string, string>();
  private readonly datasets = new Map<string, Dataset>();
  private readonly metrics = new Map<string, Metric>();
  private readonly series = new Map<string, Series>();

  addAsset(asset: Asset) {
    if (!isId(asset.id) || !isId(asset.code) || !asset.name.trim()
      || !['crypto', 'currency', 'equity', 'commodity', 'index'].includes(asset.type)) throw new Error('invalid-asset');
    return register(this.assets, asset.id, asset);
  }

  addVenue(venue: NamedEntity) {
    if (!isId(venue.id) || !venue.name.trim()) throw new Error('invalid-venue');
    return register(this.venues, venue.id, venue);
  }

  addProvider(provider: NamedEntity) {
    if (!isId(provider.id) || !provider.name.trim()) throw new Error('invalid-provider');
    return register(this.providers, provider.id, provider);
  }

  addMacro(subject: NamedEntity): Subject {
    if (!isId(subject.id) || !subject.name.trim()) throw new Error('invalid-macro');
    register(this.macros, subject.id, subject);
    return freeze({ kind: 'macro', id: subject.id });
  }

  addAggregate(aggregate: Aggregate): Subject {
    if (!isId(aggregate.id) || !aggregate.name.trim() || !aggregate.coverage.trim()
      || !aggregate.constituents.length || aggregate.constituents.some(subject => !this.hasSubject(subject))
      || new Set(aggregate.constituents.map(subject => canonicalKey(subject))).size !== aggregate.constituents.length) {
      throw new Error('invalid-aggregate');
    }
    register(this.aggregates, aggregate.id, aggregate);
    return freeze({ kind: 'aggregate', id: aggregate.id });
  }

  getAggregate(id: string) { return this.aggregates.get(id); }

  addInstrument(instrument: Instrument): Subject {
    const { venueId, market, listingId, baseAssetId, quoteAssetId, settlementAssetId,
      contract, expiryMs, strike, optionSide, priceBounds, contractMetadata } = instrument;
    const base = this.assets.get(baseAssetId);
    const cash = market === 'spot' || market === 'equity';
    const dated = market === 'future' || market === 'option';
    if (!this.venues.has(venueId) || !isId(listingId) || !base || !this.assets.has(quoteAssetId)
      || !this.assets.has(settlementAssetId) || !['spot', 'perpetual', 'future', 'option', 'equity'].includes(market)
      || (market === 'equity' && base.type !== 'equity')
      || !['cash', 'linear', 'inverse', 'other'].includes(contract) || (contract === 'cash') !== cash
      || (dated ? !isTimestamp(expiryMs) : expiryMs !== null)
      || (market === 'option' ? !isFiniteNumber(strike) || strike <= 0 || !['call', 'put'].includes(optionSide ?? '')
        : strike !== null || optionSide !== null)
      || !['positive', 'nonnegative', 'signed'].includes(priceBounds)
      || (base.type === 'crypto' && market !== 'option' && priceBounds !== 'positive')
      || (market === 'option' && priceBounds === 'signed')) throw new Error('invalid-instrument');
    if (contractMetadata) {
      const { version, tickSize, lotSize, multiplier } = contractMetadata;
      if (!isId(version) || [tickSize, lotSize, multiplier?.value].some(value =>
        value !== undefined && (!isFiniteNumber(value) || value <= 0))
        || (multiplier && (cash || !this.assets.has(multiplier.assetId)))) {
        throw new Error('invalid-contract-metadata');
      }
    }
    const id = 'instrument:' + canonicalKey([
      venueId, market, listingId, baseAssetId, quoteAssetId, settlementAssetId, contract, expiryMs, strike, optionSide,
    ]);
    register(this.instruments, id, instrument);
    return freeze({ kind: 'instrument', id });
  }

  getInstrument(id: string) { return this.instruments.get(id); }

  addSymbolMapping(providerId: string, version: string, symbol: string, instrumentId: string) {
    if (!this.providers.has(providerId) || !isId(version) || !symbol.trim() || !this.instruments.has(instrumentId)) {
      throw new Error('invalid-symbol-mapping');
    }
    const key = canonicalKey([providerId, version, symbol]);
    const previous = this.symbols.get(key);
    if (previous && previous !== instrumentId) throw new Error('ambiguous-symbol-mapping');
    this.symbols.set(key, instrumentId);
  }

  resolveSymbol(providerId: string, version: string, symbol: string) {
    return this.symbols.get(canonicalKey([providerId, version, symbol]));
  }

  addDataset(dataset: Dataset) {
    const { id, providerId, origin, rights, sourceId, termsRevision } = dataset;
    if (![id, sourceId, termsRevision].every(isId)
      || !['synthetic', 'manual', 'provider', 'derived'].includes(origin)
      || (providerId !== null && !this.providers.has(providerId)) || (origin === 'provider' && providerId === null)
      || !['approved', 'unknown', 'review-required'].includes(rights.status)
      || !Array.isArray(rights.allowed) || !rights.allowed.every(purpose => purposes.includes(purpose))
      || (rights.expiresAtMs !== null && !isTimestamp(rights.expiresAtMs))) throw new Error('invalid-dataset');
    return register(this.datasets, id, dataset);
  }

  getDataset(id: string) { return this.datasets.get(id); }

  addMetric(metric: Metric) {
    if (!isId(metric.id) || !['scalar', 'candle'].includes(metric.shape) || !metric.units.length
      || !metric.subjects.length || !['event', 'period'].includes(metric.timeBasis)
      || !['instrument', 'nonnegative', 'signed'].includes(metric.sign)
      || (metric.freshness && (!positiveInteger(metric.freshness.maxAgeMs)
        || !['observation', 'periodEnd', 'availability'].includes(metric.freshness.basis)))) {
      throw new Error('invalid-metric');
    }
    return register(this.metrics, metric.id, metric);
  }

  getMetric(id: string) { return this.metrics.get(id); }

  addSeries(descriptor: SeriesDescriptor) {
    const { datasetId, subject, metricId, interval, unit, origin, method, methodVersion, parameters, coverage } = descriptor;
    const dataset = this.getDataset(datasetId);
    const metric = this.getMetric(metricId);
    if (!dataset || dataset.origin !== origin || !metric || !this.hasSubject(subject) || !metric.subjects.includes(subject.kind)
      || !metric.units.includes(unit.kind) || !this.unitCompatible(unit, subject, metric)
      || !isId(method) || !isId(methodVersion) || !isRecord(parameters)
      || !Object.entries(parameters).every(([key, value]) => isId(key) &&
        (isFiniteNumber(value) || typeof value === 'string' || typeof value === 'boolean'))
      || (coverage !== undefined && (typeof coverage !== 'string' || !coverage.trim()))
      || (metric.shape === 'candle' && interval === null)) throw new Error('invalid-series');
    if (interval !== null && (interval.kind === 'utc'
      ? !utcDurations.includes(interval.durationMs) || !['native', 'aggregate'].includes(interval.stage)
      : interval.kind !== 'session' || !isId(interval.calendarId) || !isId(interval.label))) {
      throw new Error('invalid-interval');
    }
    if (metric.instrumentMarkets && !metric.instrumentMarkets.some(market => this.getInstrument(subject.id)?.market === market)) {
      throw new Error('invalid-series-instrument');
    }
    const identity = {
      datasetId, subject: { kind: subject.kind, id: subject.id }, metricId,
      interval: interval?.kind === 'utc'
        ? { kind: interval.kind, durationMs: interval.durationMs, stage: interval.stage }
        : interval && { kind: interval.kind, calendarId: interval.calendarId, label: interval.label },
      unit, method, methodVersion, parameters, coverage, origin,
    };
    const id = 'series:' + canonicalKey(identity);
    return this.series.get(id) ?? register(this.series, id, { ...identity, id });
  }

  getSeries(id: string) { return this.series.get(id); }

  private hasSubject(subject: Subject): boolean {
    switch (subject.kind) {
      case 'instrument': return this.instruments.has(subject.id);
      case 'asset': return this.assets.has(subject.id);
      case 'macro': return this.macros.has(subject.id);
      case 'aggregate': return this.aggregates.has(subject.id);
    }
    return false;
  }

  private unitCompatible(unit: Unit, subject: Subject, metric: Metric): boolean {
    const instrument = subject.kind === 'instrument' ? this.getInstrument(subject.id) : undefined;
    switch (unit.kind) {
      case 'price':
        return matchesFields(unit, { kind: 'price', quoteAssetId: unit.quoteAssetId, per: unit.per, denominatorId: unit.denominatorId })
          && !!instrument && unit.quoteAssetId === instrument.quoteAssetId
          && (unit.per === 'base' ? unit.denominatorId === instrument.baseAssetId
            : unit.per === 'contract' && instrument.contract !== 'cash' && unit.denominatorId === subject.id);
      case 'quantity':
        if (!matchesFields(unit, { kind: 'quantity', basis: unit.basis, referenceId: unit.referenceId })) return false;
        if (unit.basis === 'contracts') return !!instrument && instrument.contract !== 'cash' && unit.referenceId === subject.id;
        if (unit.basis === 'base') return unit.referenceId === (instrument?.baseAssetId ?? (subject.kind === 'asset' ? subject.id : null));
        return unit.basis === 'quote' && !!instrument && unit.referenceId === instrument.quoteAssetId;
      case 'decimal':
        if (unit.basis !== metric.decimalBasis) return false;
        if (unit.basis === 'funding') return positiveInteger(unit.durationMs)
          && matchesFields(unit, { kind: 'decimal', basis: 'funding', durationMs: unit.durationMs });
        if (unit.basis === 'iv') return positiveInteger(unit.yearBasisDays)
          && matchesFields(unit, { kind: 'decimal', basis: 'iv', yearBasisDays: unit.yearBasisDays });
        return matchesFields(unit, { kind: 'decimal', basis: 'return' });
      case 'count':
      case 'indexPoints':
        return matchesFields(unit, { kind: unit.kind });
    }
  }
}

export function permits(dataset: Dataset, purpose: Purpose, nowMs: number): boolean {
  if (!isTimestamp(nowMs) || !purposes.includes(purpose) || dataset.rights.status !== 'approved'
    || (dataset.rights.expiresAtMs !== null && nowMs >= dataset.rights.expiresAtMs)
    || !dataset.rights.allowed.includes(purpose) || dataset.origin === 'derived') return false;
  return dataset.origin !== 'manual' || ['acquire', 'retain', 'internalResearch', 'derivedCalculation'].includes(purpose);
}
