import type { Scenario } from '../domain/types';
import { decodeScenario, isScenario, record } from '../domain/validation';
import { migrateScenario } from './migration';
import type { LegacyScenario, MigrationChoices } from './migration';

export const SCHEMA_VERSION = 3;
export const keys = {
  draft: 'optionpilot.calculator.draft.v3', saved: 'optionpilot.calculator.saved.v3',
  hidden: 'optionpilot.calculator.legacy-hidden.v3',
  v1Draft: 'optionpilot.draft.v1', v1Saved: 'optionpilot.saved.v1',
  v2Draft: 'optionpilot.v2.draft', v2Saved: 'optionpilot.v2.saved',
} as const;

export type SavedScenario = {
  id: string; name: string; createdAt: string; scenario: Scenario; origin?: string;
};
export type ScenarioMetadata = { name?: string; id?: string; createdAt?: string; exportedAt?: string };
type RecordMetadata = { id: string; name: string; createdAt: string; scenario: unknown; origin?: unknown };

function metadata(x: unknown): x is RecordMetadata {
  return record(x) && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.createdAt === 'string';
}

function read(key: string, storage: Storage): unknown {
  try {
    const raw = storage.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function readMetadata(value: unknown): ScenarioMetadata {
  if (!record(value)) return {};
  const { name, id, createdAt, exportedAt } = value;
  return {
    name: typeof name === 'string' ? name : undefined,
    id: typeof id === 'string' ? id : undefined,
    createdAt: typeof createdAt === 'string' ? createdAt : undefined,
    exportedAt: typeof exportedAt === 'string' ? exportedAt : undefined,
  };
}

export function readDraftRecord(storage: Storage = localStorage): { scenario: Scenario; metadata: ScenarioMetadata } | null {
  const value = read(keys.draft, storage);
  if (record(value) && value.schemaVersion === SCHEMA_VERSION) {
    const draft = decodeScenario(value.scenario, true);
    if (draft) return { scenario: draft, metadata: readMetadata(value.metadata) };
  }
  const old = read(keys.v1Draft, storage);
  if (!record(old)) return null;
  try {
    return { scenario: migrateScenario({ version: 1, origin: 'v1:draft', id: 'v1:draft', name: 'V1 draft', scenario: old, draft: true }), metadata: {} };
  } catch {
    return null;
  }
}

export function readDraft(storage: Storage = localStorage): Scenario | null {
  return readDraftRecord(storage)?.scenario ?? null;
}

export function writeDraft(scenario: Scenario, storage: Storage = localStorage, metadata: ScenarioMetadata = {}): void {
  storage.setItem(keys.draft, JSON.stringify({ schemaVersion: SCHEMA_VERSION, scenario, metadata }));
}

type CurrentSavedState = { saved: SavedScenario[]; invalidItems: unknown[]; issue?: string; writable: boolean };

function readCurrentSaved(storage: Storage): CurrentSavedState {
  let raw: string | null;
  try { raw = storage.getItem(keys.saved); }
  catch { return { saved: [], invalidItems: [], issue: 'Saved plans could not be read from browser storage. No saved-plan changes can be made.', writable: false }; }
  if (raw === null) return { saved: [], invalidItems: [], writable: true };
  let value: unknown;
  try { value = JSON.parse(raw); }
  catch { return { saved: [], invalidItems: [], issue: 'Saved-plan data is malformed. It has been left untouched, and saved-plan changes are blocked until you clear calculator data.', writable: false }; }
  if (!record(value) || value.schemaVersion !== SCHEMA_VERSION || !Array.isArray(value.items)) {
    return { saved: [], invalidItems: [], issue: 'Saved-plan data uses an unknown or invalid format. It has been left untouched, and saved-plan changes are blocked until you clear calculator data.', writable: false };
  }
  const saved: SavedScenario[] = [], invalidItems: unknown[] = [];
  for (const x of value.items) {
    if (!metadata(x) || !isScenario(x.scenario)) { invalidItems.push(x); continue; }
    const scenario = decodeScenario(x.scenario)!;
    saved.push({ id: x.id, name: x.name, createdAt: x.createdAt, scenario, origin: typeof x.origin === 'string' ? x.origin : undefined });
  }
  return {
    saved, invalidItems, writable: true,
    issue: invalidItems.length ? `${invalidItems.length} saved-plan record(s) could not be decoded. They are preserved when valid plans are changed; clear calculator data only if you intend to remove them.` : undefined,
  };
}

function hiddenOrigins(storage: Storage) {
  const value = read(keys.hidden, storage);
  return new Set<string>(Array.isArray(value) ? value.filter(x => typeof x === 'string') : []);
}

function readLegacySaved(storage: Storage): LegacyScenario[] {
  const result: LegacyScenario[] = [];
  for (const [version, key] of [[1, keys.v1Saved], [2, keys.v2Saved]] as const) {
    const items = read(key, storage);
    if (!Array.isArray(items)) continue;
    for (const x of items) if (metadata(x)) {
      result.push({ version, origin: `v${version}:saved:${x.id}`, id: x.id, name: x.name, createdAt: x.createdAt, scenario: x.scenario });
    }
  }
  return result;
}

function converted(legacy: LegacyScenario, scenario: Scenario): SavedScenario {
  return { id: legacy.id, name: legacy.name, createdAt: legacy.createdAt ?? '', origin: legacy.origin, scenario };
}

export function readLibrary(storage: Storage = localStorage) {
  const current = readCurrentSaved(storage);
  const saved = current.saved;
  const seen = hiddenOrigins(storage);
  for (const item of saved) if (item.origin) seen.add(item.origin);
  const pending: LegacyScenario[] = [];
  for (const item of readLegacySaved(storage)) {
    if (seen.has(item.origin)) continue;
    seen.add(item.origin);
    try { saved.push(converted(item, migrateScenario(item))); }
    catch { pending.push(item); }
  }
  for (const [version, key] of [[1, keys.v1Draft], [2, keys.v2Draft]] as const) {
    const scenario = read(key, storage);
    if (record(scenario)) pending.push({ version, origin: `v${version}:draft`, id: key, name: `V${version} draft`, scenario, draft: true });
  }
  return { saved, pending, ...(current.issue ? { savedIssue: current.issue } : {}) };
}

export function writeSaved(items: SavedScenario[], storage: Storage = localStorage): void {
  const current = readCurrentSaved(storage);
  if (!current.writable) throw new Error(current.issue ?? 'Saved plans could not be read safely; no changes were made.');
  storage.setItem(keys.saved, JSON.stringify({ schemaVersion: SCHEMA_VERSION, items: [...items, ...current.invalidItems] }));
}

export function libraryKey(item: SavedScenario): string {
  return item.origin ?? `saved:${item.id}`;
}

export function recoverSaved(legacy: LegacyScenario, choices: MigrationChoices, storage: Storage = localStorage) {
  const scenario = migrateScenario(legacy, choices);
  const item = converted(legacy, scenario);
  const items = readLibrary(storage).saved;
  if (!items.some(x => x.origin === item.origin)) writeSaved([item, ...items], storage);
  return items.find(x => x.origin === item.origin) ?? item;
}

export function deleteSaved(item: SavedScenario, storage: Storage = localStorage): void {
  const current = readCurrentSaved(storage);
  if (!current.writable) throw new Error(current.issue ?? 'Saved plans could not be read safely; no changes were made.');
  const items = readLibrary(storage).saved.filter(x => libraryKey(x) !== libraryKey(item));
  writeSaved(items, storage);
  if (item.origin) {
    const hidden = hiddenOrigins(storage);
    hidden.add(item.origin);
    storage.setItem(keys.hidden, JSON.stringify([...hidden]));
  }
}

export function clearCalculatorData(storage: Storage = localStorage): void {
  for (const key of Object.values(keys)) storage.removeItem(key);
}

export function exportScenario(scenario: Scenario, name = 'OptionPilot scenario'): string {
  if (!isScenario(scenario)) throw new Error('Complete the scenario before exporting.');
  return JSON.stringify({ schemaVersion: SCHEMA_VERSION, name, exportedAt: new Date().toISOString(), scenario }, null, 2);
}

export type ImportResult =
  | { kind: 'ready'; name: string; scenario: Scenario; metadata: ScenarioMetadata }
  | { kind: 'legacy'; legacy: LegacyScenario };

export function parseScenarioImport(text: string): ImportResult {
  let value: unknown;
  try { value = JSON.parse(text); }
  catch { throw new Error('This file is not valid JSON.'); }
  if (!record(value) || typeof value.name !== 'string' || !record(value.scenario)) throw new Error('Invalid OptionPilot scenario file.');
  const { name, schemaVersion, scenario } = value;
  const metadata = readMetadata(value);
  if (schemaVersion === SCHEMA_VERSION) {
    if (!isScenario(scenario)) throw new Error('Scenario inputs in this file are invalid.');
    return { kind: 'ready', name, scenario: decodeScenario(scenario)!, metadata };
  }
  if (schemaVersion === 1 || schemaVersion === 2) {
    const fields = schemaVersion === 1 ? ['spot', 'strike', 'entryPremium']
      : ['spotLow', 'spotHigh', 'strike', 'entryPremiumLow', 'entryPremiumHigh'];
    if ((scenario.optionType !== 'call' && scenario.optionType !== 'put') || !fields.every(key => Object.hasOwn(scenario, key))) {
      throw new Error('The legacy file is missing its option type or quote fields.');
    }
    const legacy: LegacyScenario = { ...metadata, version: schemaVersion, origin: 'import', id: metadata.id ?? 'import', name, scenario };
    try { return { kind: 'ready', name, scenario: migrateScenario(legacy), metadata }; }
    catch { return { kind: 'legacy', legacy }; }
  }
  throw new Error('Unsupported OptionPilot scenario version.');
}
