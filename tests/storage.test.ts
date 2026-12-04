import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearCalculatorData, deleteSaved, exportScenario, keys, parseScenarioImport, readDraft, readDraftRecord, readLibrary,
  recoverSaved, writeDraft, writeSaved,
} from '../src/storage/scenarios';
import { migrateScenario } from '../src/storage/migration';
import type { LegacyScenario, MigrationChoices } from '../src/storage/migration';
import { scenario, v1, v2 } from './fixtures';

const createdAt = '2026-11-20T08:00:00.000Z';
const saved = (data: unknown) => ({ id: 'original-id', name: 'Example', createdAt, scenario: data });
const choices = { fx: 80, btcCurrency: 'INR', cashCurrency: 'INR', premiumMode: 'perBtc', referenceBtc: 0 } satisfies MigrationChoices;
const rawImport = (schemaVersion: number, data: unknown) => JSON.stringify({ schemaVersion, name: 'Example', scenario: data });

beforeEach(() => localStorage.clear());

describe('scenario compatibility', () => {
  it('round trips corrected JSON and draft data, preserving unfinished required fields', () => {
    expect(parseScenarioImport(exportScenario(scenario, 'Fixture'))).toMatchObject({ kind: 'ready', name: 'Fixture', scenario, metadata: { name: 'Fixture', exportedAt: expect.any(String) } });
    writeDraft({ ...scenario, spotLow: NaN });
    expect(readDraft()?.spotLow).toBeNaN();
    expect(readDraft()?.quantity).toBe(scenario.quantity);
  });

  it('retains the active plan name, source identity and timestamps through draft reload', () => {
    const metadata = { id: 'fixture', name: 'Imported plan', createdAt, exportedAt: '2026-12-01T12:00:00.000Z' };
    writeDraft(scenario, localStorage, metadata);
    expect(readDraftRecord()).toEqual({ scenario, metadata });
  });

  it('migrates V1 draft amounts, ranges, exposure and manual Greeks at the saved FX rate', () => {
    localStorage.setItem(keys.v1Draft, JSON.stringify(v1));
    const draft = readDraft()!;
    expect(draft.spotLow).toEqual(v1.spot);
    expect(draft.spotHigh).toEqual(v1.spot);
    expect(draft.targetSpotHigh).toEqual(v1.targetSpot);
    expect(draft.stopSpotLow).toEqual(v1.stopSpot);
    expect(draft.entryPremiumLow).toBe(50100);
    expect(draft.entryPremiumHigh).toBe(50100);
    expect(draft.accountCapital).toBe(835000);
    expect(draft.fixedFeePerSide).toBe(167);
    expect(draft.spread).toBe(417.5);
    expect(draft.exposureBtc).toBe(.001);
    expect(draft.stopIvChangePp).toBe(-5);
    expect(draft.greekMode).toBe('manual');
    expect(draft.manualGreeks).toEqual({ delta: .5, gamma: .0001, vegaPerIvPoint: 12, thetaPerDay: -48 });
    expect(localStorage.getItem(keys.v1Draft)).toBe(JSON.stringify(v1));
  });

  it('makes V1 saved plans and JSON exports readable and preserves provenance and metadata', () => {
    localStorage.setItem(keys.v1Saved, JSON.stringify([saved(v1)]));
    const first = readLibrary();
    expect(first.pending).toEqual([]);
    expect(first.saved[0]).toMatchObject({ name: 'Example', createdAt, id: 'original-id', origin: 'v1:saved:original-id' });
    writeSaved(first.saved);
    expect(readLibrary().saved).toEqual(first.saved);
    expect(parseScenarioImport(rawImport(1, v1))).toMatchObject({ kind: 'ready', scenario: first.saved[0].scenario });
  });

  it('does not guess a missing V1 FX rate and accepts a confirmed rate', () => {
    const parsed = parseScenarioImport(rawImport(1, { ...v1, usdInr: 0 }));
    expect(parsed.kind).toBe('legacy');
    if (parsed.kind !== 'legacy') throw new Error('Expected legacy recovery');
    expect(() => migrateScenario(parsed.legacy)).toThrow('positive INR per USD');
    expect(migrateScenario(parsed.legacy, { fx: 80 }).entryPremiumLow).toBe(48000);
  });

  it('leaves staged V2 drafts and saved plans pending without explicit units and FX', () => {
    localStorage.setItem(keys.v2Draft, JSON.stringify(v2));
    localStorage.setItem(keys.v2Saved, JSON.stringify([saved(v2)]));
    expect(readDraft()).toBeNull();
    expect(readLibrary().pending.map(x => x.origin)).toEqual(['v2:saved:original-id', 'v2:draft']);
    expect(readLibrary().saved).toEqual([]);
    expect(parseScenarioImport(rawImport(2, v2))).toMatchObject({ kind: 'legacy', legacy: { version: 2 } });
  });

  it('converts V2 only from confirmed units and keeps total-premium reference explicit', () => {
    const parsed = parseScenarioImport(rawImport(2, v2));
    if (parsed.kind !== 'legacy') throw new Error('Expected legacy recovery');
    expect(() => migrateScenario(parsed.legacy, { fx: 80 })).toThrow('Confirm');
    const normalized = migrateScenario(parsed.legacy, choices);
    expect(normalized.spotLow).toBe(87500);
    expect(normalized.entryPremiumLow).toBe(100);
    expect(normalized.usdInr).toBe(80);
    const position = { ...choices, btcCurrency: 'USD', cashCurrency: 'USD', premiumMode: 'position' } as const;
    expect(() => migrateScenario(parsed.legacy, position)).toThrow('positive BTC exposure');
    expect(migrateScenario(parsed.legacy, { ...position, referenceBtc: .003 })).toMatchObject({
      spotLow: 7000000, entryPremiumLow: 8000, accountCapital: 80000, spread: 160,
      premiumMode: 'position', premiumReferenceBtc: .003,
    });
  });

  it('recovers a V2 saved plan idempotently and leaves its original record untouched', () => {
    const raw = JSON.stringify([saved(v2)]);
    localStorage.setItem(keys.v2Saved, raw);
    const legacy = readLibrary().pending[0];
    expect(recoverSaved(legacy, choices)).toMatchObject({ id: 'original-id', name: 'Example', createdAt });
    recoverSaved(legacy, choices);
    expect(readLibrary().saved).toHaveLength(1);
    expect(readLibrary().pending).toHaveLength(0);
    expect(localStorage.getItem(keys.v2Saved)).toBe(raw);
    deleteSaved(readLibrary().saved[0]);
    expect(readLibrary()).toEqual({ saved: [], pending: [] });
    expect(localStorage.getItem(keys.v2Saved)).toBe(raw);
  });

  it('retains invalid legacy records that fail migration and rejects invalid corrected imports', () => {
    const invalid = { ...v2, spotHigh: 1 };
    const raw = JSON.stringify([saved(invalid)]);
    localStorage.setItem(keys.v2Saved, raw);
    const legacy: LegacyScenario = readLibrary().pending[0];
    expect(() => recoverSaved(legacy, choices)).toThrow('incomplete or invalid');
    expect(localStorage.getItem(keys.v2Saved)).toBe(raw);
    expect(readLibrary().pending).toHaveLength(1);
    expect(() => parseScenarioImport('{bad')).toThrow('valid JSON');
    expect(() => parseScenarioImport(rawImport(1, {}))).toThrow('missing its option type or quote fields');
    expect(() => parseScenarioImport(rawImport(2, { ...v2, optionType: 'invalid' }))).toThrow('missing its option type or quote fields');
    expect(() => parseScenarioImport(rawImport(3, { ...scenario, optionType: 'invalid' }))).toThrow('invalid');
    expect(() => parseScenarioImport(rawImport(99, scenario))).toThrow('Unsupported');
  });

  it('recovers an earlier V2 zero-quantity saved plan as an editable draft', () => {
    localStorage.setItem(keys.v2Saved, JSON.stringify([saved({ ...v2, quantity: 0 })]));
    const legacy = readLibrary().pending[0];
    expect(() => recoverSaved(legacy, choices)).toThrow('editable draft');
    const draft = migrateScenario({ ...legacy, draft: true }, choices);
    writeDraft(draft);
    expect(readDraft()?.quantity).toBe(0);
    expect(readLibrary().pending[0].origin).toBe(legacy.origin);
  });

  it('ignores malformed saved storage without affecting valid draft storage', () => {
    localStorage.setItem(keys.saved, '{bad');
    localStorage.setItem(keys.v1Saved, 'null');
    writeDraft(scenario);
    expect(readLibrary()).toMatchObject({ saved: [], pending: [], savedIssue: expect.stringContaining('malformed') });
    expect(readDraft()).toEqual(scenario);
  });

  it('blocks a save when the V3 saved list is malformed and preserves its exact original text', () => {
    const raw = '{"schemaVersion":3,"items":[truncated';
    localStorage.setItem(keys.saved, raw);
    expect(readLibrary().savedIssue).toMatch(/malformed.*left untouched/i);
    expect(() => writeSaved([{ id: 'new', name: 'New plan', createdAt, scenario }])).toThrow(/left untouched/i);
    expect(localStorage.getItem(keys.saved)).toBe(raw);
  });

  it('preserves mixed valid and invalid V3 saved records when saving or renaming a valid plan', () => {
    const invalid = { id: 'broken', name: 'Broken', createdAt, scenario: { ...scenario, optionType: 'other' } };
    localStorage.setItem(keys.saved, JSON.stringify({ schemaVersion: 3, items: [saved(scenario), invalid] }));
    const library = readLibrary();
    expect(library.saved).toHaveLength(1);
    expect(library.savedIssue).toMatch(/1 saved-plan record.*preserved/i);
    writeSaved([{ ...library.saved[0], name: 'Renamed' }]);
    const persisted = JSON.parse(localStorage.getItem(keys.saved)!);
    expect(persisted.items).toEqual([{ ...library.saved[0], name: 'Renamed' }, invalid]);
    expect(readLibrary().saved[0].name).toBe('Renamed');
  });

  it('preserves invalid V3 records when deleting a valid record and keeps ordinary deletion functional', () => {
    const invalid = { id: 'broken', name: 'Broken', createdAt, scenario: { ...scenario, optionType: 'other' } };
    const valid = { id: 'valid', name: 'Valid', createdAt, scenario };
    localStorage.setItem(keys.saved, JSON.stringify({ schemaVersion: 3, items: [valid, invalid] }));
    deleteSaved(readLibrary().saved[0]);
    const persisted = JSON.parse(localStorage.getItem(keys.saved)!);
    expect(persisted.items).toEqual([invalid]);
    expect(readLibrary().saved).toEqual([]);
    expect(readLibrary().savedIssue).toMatch(/preserved/i);
  });

  it('supports normal save, rename and delete operations for a valid V3 saved list', () => {
    writeSaved([{ id: 'one', name: 'One', createdAt, scenario }]);
    writeSaved(readLibrary().saved.map(item => ({ ...item, name: 'Renamed' })));
    expect(readLibrary().saved[0].name).toBe('Renamed');
    deleteSaved(readLibrary().saved[0]);
    expect(readLibrary().saved).toEqual([]);
  });

  it('clears only known calculator data and keeps theme and unrelated settings', () => {
    for (const key of Object.values(keys)) localStorage.setItem(key, 'null');
    localStorage.setItem('optionpilot.theme', 'light');
    localStorage.setItem('optionpilot.future.data', 'retain');
    clearCalculatorData();
    for (const key of Object.values(keys)) expect(localStorage.getItem(key)).toBeNull();
    expect(localStorage.getItem('optionpilot.theme')).toBe('light');
    expect(localStorage.getItem('optionpilot.future.data')).toBe('retain');
  });
});
