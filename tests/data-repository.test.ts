// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { alignObservation } from '../src/data/alignment';
import { dayMs, minuteMs } from '../src/data/contracts';
import { fixtureNowMs, fixtureRegistry, fixtureStartMs, minuteCandles, recordedFunding } from '../src/data/fixtures';
import { MemoryFeedRepository } from '../src/data/repository';

const request = { fromMs: fixtureStartMs, toMs: fixtureStartMs + 20 * minuteMs, purpose: 'internalResearch' } as const;
const at = (minute: number) => fixtureStartMs + minute * minuteMs;

describe('CDF-04 and CDF-06 ingestion and revision selection', () => {
  it('isolates invalid siblings and deduplicates exact normalized content across ingestion times', () => {
    const { registry, candle } = fixtureRegistry();
    let now = fixtureNowMs;
    const repo = new MemoryFeedRepository(registry, () => now);
    const [first, second] = minuteCandles(2);
    const unreadable = { ...first, get open(): number { throw Error('private input'); } };
    expect(repo.ingest(candle.id, 'synthetic', [second, { ...first, tradeCount: NaN }, unreadable, first])).toEqual({
      accepted: 2, duplicate: 0, rejected: 2,
      issues: [{ index: 1, reason: 'invalid-value' }, { index: 2, reason: 'invalid-format' }],
    });
    now++;
    expect(repo.ingest(candle.id, 'synthetic', [first, { ...first, close: 102 }])).toEqual({
      accepted: 0, duplicate: 1, rejected: 1, issues: [{ index: 1, reason: 'revision-conflict' }],
    });
    expect(repo.query({ ...request, seriesId: candle.id }).observations)
      .toMatchObject([{ startMs: at(0), metadata: { ingestedAtMs: fixtureNowMs } }, { startMs: at(1) }]);
  });

  it('handles provisional updates, finalization, explicit corrections and out-of-order history', () => {
    const { registry, candle } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
    const [first] = minuteCandles(1);
    const preliminary = { ...first, closed: false, finality: 'preliminary', availableAtMs: at(0) };
    const final = { ...first, revision: { id: 'r3', order: 3 } };
    const corrected = { ...first, revision: { id: 'r4', order: 4 }, finality: 'revised', close: 102, availableAtMs: at(5) };
    const secondPreliminary = { ...preliminary, revision: { id: 'r2', order: 2 }, close: 100, availableAtMs: at(0) + 10 };
    expect(repo.ingest(candle.id, 'synthetic', [final, secondPreliminary, preliminary, corrected]).accepted).toBe(4);
    expect(repo.ingest(candle.id, 'synthetic', [
      { ...preliminary, revision: { id: 'r5', order: 5 } },
      { ...final, revision: { id: 'other-r3', order: 3 } },
    ]).issues.map(issue => issue.reason)).toEqual(['finality-regression', 'revision-conflict']);
    const range = { ...request, seriesId: candle.id };
    expect(repo.latest({ ...range, asOfMs: at(1) }).observations).toMatchObject([{ close: 101, metadata: { finality: 'final' } }]);
    expect(repo.latest(range).observations).toMatchObject([{ close: 102, metadata: { finality: 'revised' } }]);
  });

  it('accepts an explicitly ordered final correction and records local ingestion order separately', () => {
    const { registry, candle } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
    const [first] = minuteCandles(1);
    const corrected = { ...first, close: 102, revision: { id: 'provider-2', order: 2 }, availableAtMs: at(5) };
    expect(repo.ingest(candle.id, 'synthetic', [corrected, first])).toMatchObject({ accepted: 2, rejected: 0 });
    const range = { ...request, seriesId: candle.id };
    expect(repo.latest({ ...range, asOfMs: at(1) }).observations).toMatchObject([
      { close: 101, metadata: { revision: { id: 'r1', order: 1 }, ingestionSequence: 2 } },
    ]);
    expect(repo.latest(range).observations).toMatchObject([
      { close: 102, metadata: { revision: { id: 'provider-2', order: 2 }, ingestionSequence: 1 } },
    ]);
  });

  it('updates provisional observations, enforces revision ordering and counts all retained versions against capacity', () => {
    const { registry, candle } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs, 2);
    const [first, second] = minuteCandles(2);
    const open = { ...first, closed: false, finality: 'preliminary', availableAtMs: at(0) };
    const update = { ...open, close: 102, revision: { id: 'r2', order: 2 }, availableAtMs: at(0) + 1000 };
    expect(repo.ingest(candle.id, 'synthetic', [open]).accepted).toBe(1);
    expect(repo.query({ ...request, seriesId: candle.id }).status).toBe('missing');
    expect(repo.ingest(candle.id, 'synthetic', [update]).accepted).toBe(1);
    expect(repo.query({ ...request, seriesId: candle.id, includeOpen: true }).observations).toMatchObject([{ close: 102 }]);
    const unknownOrder = { ...open, revision: { id: 'unknown', order: null } };
    const finalAtCapacity = { ...first, revision: { id: 'r3', order: 3 } };
    expect(repo.ingest(candle.id, 'synthetic', [unknownOrder, update, finalAtCapacity, second])).toMatchObject({
      accepted: 0, duplicate: 1, rejected: 3, issues: [
        { index: 0, reason: 'revision-order-unknown' }, { index: 2, reason: 'capacity' }, { index: 3, reason: 'capacity' },
      ],
    });
    expect(repo.latest({ ...request, seriesId: candle.id, includeOpen: true, asOfMs: at(1) }).status).toBe('missing');
  });

  it('keeps distinct scalar event identities at the same time and preserves a true zero', () => {
    const { registry, openInterest } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
    const row = {
      version: 1, kind: 'scalar', unit: openInterest.unit, value: 0, atMs: at(5), availableAtMs: at(5),
      revision: { id: 'r1', order: 1 }, finality: 'final',
    };
    expect(repo.ingest(openInterest.id, 'synthetic', [
      { ...row, value: 12, eventId: 'b' }, { ...row, value: null }, { ...row, eventId: 'a' },
    ])).toMatchObject({ accepted: 2, rejected: 1 });
    expect(repo.query({ ...request, seriesId: openInterest.id }).observations).toMatchObject([
      { value: 0, eventId: 'a' }, { value: 12, eventId: 'b' },
    ]);
  });
});

describe('CDF-03 and CDF-07 query boundaries and rights', () => {
  it('caches identical authorized reads and invalidates them when the series receives a correction', () => {
    const { registry, candle } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
    const [first] = minuteCandles(1);
    repo.ingest(candle.id, 'synthetic', [first]);
    const range = { ...request, seriesId: candle.id };
    const firstRead = repo.query(range);
    expect(repo.query({ ...range })).toBe(firstRead);
    expect(repo.query({ ...range, purpose: 'publicDisplay' })).not.toBe(firstRead);
    expect(repo.query({ ...range, asOfMs: at(1) })).not.toBe(firstRead);
    repo.ingest(candle.id, 'synthetic', [first]);
    expect(repo.query(range)).toBe(firstRead);
    repo.ingest(candle.id, 'synthetic', [{ ...first, revision: { id: 'r2', order: 2 }, close: 102, availableAtMs: at(2) }]);
    expect(repo.query(range)).not.toBe(firstRead);
    expect(repo.query(range).observations).toMatchObject([{ close: 102 }]);
    expect(repo.query({ ...range, asOfMs: at(1) }).observations).toMatchObject([{ close: 101 }]);
  });

  it('evicts only cached answers, preserves rejected capacity and rechecks rights and clock', () => {
    const { registry, candle } = fixtureRegistry();
    const source = registry.getDataset(candle.datasetId)!;
    const limited = registry.addDataset({ ...source, id: 'cache-expiring', rights: {
      ...source.rights, expiresAtMs: fixtureNowMs + 1,
    } });
    const series = registry.addSeries({ ...candle, datasetId: limited.id });
    let now = fixtureNowMs;
    const repo = new MemoryFeedRepository(registry, () => now, 1, 2, 1);
    const [first, second] = minuteCandles(2);
    const range = { ...request, seriesId: series.id };
    expect(repo.ingest(series.id, 'synthetic', [first, second]).issues).toEqual([{ index: 1, reason: 'capacity' }]);
    const cached = repo.query(range);
    expect(repo.query(range)).toBe(cached);
    expect(repo.query({ ...range, signal: AbortSignal.abort() }).reasons).toEqual(['cancelled']);
    repo.latest({ ...range, toMs: at(1) });
    const rebuilt = repo.query(range);
    expect(rebuilt).not.toBe(cached);
    expect(rebuilt.observations[0]).toBe(cached.observations[0]);
    now++;
    expect(repo.query(range).reasons).toEqual(['permission-denied']);
  });

  it('returns sorted half-open ranges, gap coverage, explicit caps and immutable values', () => {
    const { registry, candle } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs, 25, 2);
    const rows = minuteCandles(6);
    repo.ingest(candle.id, 'synthetic', [rows[5], rows[4], rows[2], rows[1], rows[0]]);
    const query = { ...request, seriesId: candle.id, fromMs: at(1), toMs: at(5) };
    const result = repo.query(query);
    expect(result).toMatchObject({
      status: 'available', reasons: ['truncated'], freshness: 'not-applicable',
      observations: [{ startMs: at(1) }, { startMs: at(2) }],
      coverage: {
        requested: { fromMs: at(1), toMs: at(5) }, returned: { firstMs: at(1), lastMs: at(2) },
        truncated: true, eligibleCount: 3, completeness: 'partial', gaps: [{ fromMs: at(3), toMs: at(4) }],
      },
    });
    expect(Object.isFrozen(result.observations)).toBe(true);
    expect(Object.isFrozen(result.observations[0].metadata.revision)).toBe(true);
    expect(Object.isFrozen(result.source?.dataset.rights.allowed)).toBe(true);
    expect(Object.isFrozen(result.coverage.gaps[0])).toBe(true);
    expect(repo.latest(query).observations).toMatchObject([{ startMs: at(4) }]);
  });

  it('reports invalid, cancelled, unsupported and missing requests without falling back', () => {
    const { registry, candle, manualCandle } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs, 10, 2);
    repo.ingest(candle.id, 'synthetic', minuteCandles(1));
    const range = { ...request, seriesId: candle.id };
    expect(repo.query({ ...range, seriesId: 'unknown' })).toMatchObject({ status: 'unsupported', reasons: ['unknown-series'] });
    expect(repo.query({ ...range, seriesId: manualCandle.id })).toMatchObject({ status: 'missing', observations: [] });
    for (const invalid of [{ fromMs: range.toMs }, { fromMs: NaN }, { toMs: Infinity }, { limit: 0 }, { limit: 3 },
      { limit: 1.5 }, { asOfMs: fixtureNowMs + 1 }, { purpose: 'unknown' as never }]) {
      expect(repo.query({ ...range, ...invalid })).toMatchObject({ status: 'invalid', reasons: ['invalid-query'] });
    }
    expect(repo.query({ ...range, signal: AbortSignal.abort() })).toMatchObject({ status: 'invalid', reasons: ['cancelled'] });
  });

  it('isolates origin, enforces purpose-specific review and expiry, and leaks no rejected payload', () => {
    const { registry, candle, manualCandle } = fixtureRegistry();
    const synthetic = registry.getDataset(candle.datasetId)!;
    const source = registry.addDataset({ ...synthetic, id: 'recorded-provider-sample', origin: 'provider',
      providerId: 'fixture-recorder', rights: { status: 'approved', allowed: ['acquire', 'retain', 'internalResearch'],
        expiresAtMs: fixtureNowMs + 1 } });
    const providerCandle = registry.addSeries({ ...candle, datasetId: source.id, origin: 'provider' });
    const manualPolicy = registry.getDataset(manualCandle.datasetId)!;
    registry.addDataset({ ...manualPolicy, id: 'manual-outward-test', rights: { ...manualPolicy.rights,
      allowed: [...manualPolicy.rights.allowed, 'publicDisplay'] } });
    const outwardManual = registry.addSeries({ ...manualCandle, datasetId: 'manual-outward-test' });
    let now = fixtureNowMs;
    const repo = new MemoryFeedRepository(registry, () => now);
    const [row] = minuteCandles(1);
    expect(repo.ingestManual(outwardManual.id, [row]).accepted).toBe(1);
    expect(repo.ingest(outwardManual.id, 'recorded', [{ secret: 'private payload' }])).toEqual({
      accepted: 0, duplicate: 0, rejected: 1, issues: [{ index: 0, reason: 'unsupported-origin' }],
    });
    expect(repo.ingest(providerCandle.id, 'recorded', [{
      version: 'recorded-v1', kind: 'candle', unit: row.unit, symbol: 'XBTUSD', mappingVersion: 'v1', encoding: 'decimal',
      startSeconds: row.startMs / 1000, endSeconds: row.endMs / 1000, publishedSeconds: null, closed: true,
      revision: row.revision, finality: row.finality, measurement: 'derived',
      fields: ['100', '102', '99', '101', '2', '201', '1', '4'],
    }]).accepted).toBe(1);
    expect(repo.query({ ...request, seriesId: providerCandle.id }).observations).toMatchObject([
      { metadata: { origin: 'provider', measurement: 'derived', availableAtMs: null } },
    ]);
    for (const series of [providerCandle, outwardManual]) {
      expect(repo.query({ ...request, seriesId: series.id, purpose: 'publicDisplay' }))
        .toMatchObject({ status: 'unsupported', source: null, observations: [], reasons: ['permission-denied'] });
    }
    now++;
    expect(repo.query({ ...request, seriesId: providerCandle.id, asOfMs: at(2) }))
      .toMatchObject({ status: 'unsupported', source: null, reasons: ['permission-denied'] });
  });
});

describe('CDF-08 information cutoffs, freshness and alignment', () => {
  it('uses an eligible prior OI observation, reports the 09:10 gap, and excludes 09:15 and unknown availability', async () => {
    const { registry, openInterest } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
    const t = (minute: number) => at(9 * 60 + minute);
    const row = {
      version: 1, kind: 'scalar', unit: openInterest.unit, value: 50, finality: 'final',
      revision: { id: 'r1', order: 1 },
    };
    repo.ingest(openInterest.id, 'synthetic', [
      { ...row, atMs: t(5), availableAtMs: t(5) },
      { ...row, atMs: t(15), availableAtMs: t(15) },
    ]);
    const range = { ...request, seriesId: openInterest.id, fromMs: t(5), toMs: t(16), asOfMs: t(10) };
    expect(repo.query(range)).toMatchObject({
      observations: [{ atMs: t(5) }],
      coverage: { completeness: 'partial', assessedToMs: t(15), gaps: [{ fromMs: t(10), toMs: t(15) }] },
    });
    const align = { seriesId: openInterest.id, purpose: 'internalResearch', targetMs: t(10) } as const;
    expect(await alignObservation(repo, { ...align, match: 'exact', durationMs: 5 * minuteMs }))
      .toMatchObject({ status: 'missing', reason: 'no-observations' });
    expect(await alignObservation(repo, { ...align, match: 'latest', maxAgeMs: 5 * minuteMs }))
      .toMatchObject({ status: 'available', ageMs: 5 * minuteMs, observation: { atMs: t(5) } });
    expect(await alignObservation(repo, { ...align, match: 'latest', maxAgeMs: 5 * minuteMs - 1 }))
      .toEqual({ status: 'missing', reason: 'maximum-age-exceeded' });
    repo.ingest(openInterest.id, 'synthetic', [{ ...row, atMs: t(10), availableAtMs: null }]);
    expect(await alignObservation(repo, { ...align, match: 'exact', durationMs: 5 * minuteMs }))
      .toMatchObject({ status: 'missing', reason: 'availability-unknown' });
    expect(await alignObservation(repo, { ...align, match: 'latest', maxAgeMs: 5 * minuteMs }))
      .toMatchObject({ status: 'available', observation: { atMs: t(5) } });
  });

  it('gates a delayed release and later revision by publication time instead of event or ingestion time', () => {
    const { registry, funding } = fixtureRegistry();
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs);
    const initial = recordedFunding(funding.unit);
    const delayed = { ...initial, publishedSeconds: initial.publishedSeconds + 60 };
    const revised = { ...delayed, value: '-0.01', revision: { id: 'r2', order: 2 },
      finality: 'revised', publishedSeconds: delayed.publishedSeconds + 60 };
    expect(repo.ingest(funding.id, 'recorded', [revised, delayed]).accepted).toBe(2);
    const range = { ...request, seriesId: funding.id, toMs: fixtureStartMs + dayMs };
    expect(repo.query({ ...range, asOfMs: 1000 * initial.publishedSeconds }).status).toBe('missing');
    expect(repo.query({ ...range, asOfMs: 1000 * delayed.publishedSeconds }).observations).toMatchObject([{ value: 0.0001 }]);
    expect(repo.query({ ...range, asOfMs: 1000 * revised.publishedSeconds }).observations).toMatchObject([{ value: -0.0001 }]);
  });

  it('measures non-synthetic freshness against the metric clock and reports unknown publication separately', () => {
    const { registry, candle, funding } = fixtureRegistry();
    const source = registry.getDataset(candle.datasetId)!;
    const dataset = registry.addDataset({ ...source, id: 'manual-funding', origin: 'manual' });
    const manual = registry.addSeries({ ...funding, datasetId: dataset.id, origin: 'manual' });
    const repo = new MemoryFeedRepository(registry, () => fixtureNowMs + 3 * dayMs);
    const input = {
      version: 1, kind: 'scalar', unit: manual.unit, value: 0.001, atMs: at(480), periodStartMs: at(0),
      availableAtMs: at(720), finality: 'final', revision: { id: 'r1', order: 1 },
    } as const;
    repo.ingestManual(manual.id, [input]);
    const range = { ...request, toMs: fixtureStartMs + dayMs, seriesId: manual.id };
    expect(repo.latest({ ...range, asOfMs: at(720) + dayMs }).freshness).toBe('fresh');
    expect(repo.latest({ ...range, asOfMs: at(720) + dayMs + 1 }).freshness).toBe('stale');
    repo.ingestManual(manual.id, [{ ...input, availableAtMs: null, finality: 'revised', revision: { id: 'r2', order: 2 } }]);
    expect(repo.latest(range)).toMatchObject({ freshness: 'unknown', reasons: ['availability-unknown'] });
    expect(repo.latest({ ...range, asOfMs: at(720) + dayMs })).toMatchObject({ freshness: 'fresh',
      reasons: ['availability-unknown'], observations: [{ metadata: { revision: { id: 'r1' } } }] });
  });
});
