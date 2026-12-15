import { themes } from './preferences';
import type { DataMode } from './preferences';
import { colorFormat, colorRoles, contrasts, defaultAppearance, densities, fontFamilies, headingFonts, motionOptions, themePresets } from './theme';
import type { Appearance } from './theme';
import { timeframes } from './chartConfig';
import type { ChartConfig } from './chartConfig';

export const locales = ['en', 'hi', 'mr', 'pa-IN'] as const;
export type Locale = typeof locales[number];
export const displayRegions = ['en-IN', 'en-US', 'hi-IN', 'mr-IN', 'pa-IN'] as const;
export const timezones = ['Asia/Kolkata', 'UTC', 'system', 'America/New_York', 'Europe/London', 'Asia/Singapore'] as const;
export const notificationCategories = ['application', 'workspace', 'data-health'] as const;
export type NotificationCategory = typeof notificationCategories[number];
export const startupPages = ['markets', 'preferred', 'calculator'] as const;
export const preferredAssets = ['', 'bitcoin'] as const;
export const preferencesKey = 'optionpilot.platform.preferences';
export const maxPreferenceBytes = 32_768;

export interface GeneralPreferences {
  language: Locale | 'auto';
  region: typeof displayRegions[number];
  timezone: typeof timezones[number];
  numberStyle: 'indian' | 'international';
  currency: 'INR' | 'USD';
  dataMode: DataMode;
  startup: typeof startupPages[number];
  asset: typeof preferredAssets[number];
  timeframe: ChartConfig['timeframe'] | 'workspace';
}
export interface Preferences {
  version: 1;
  general: GeneralPreferences;
  appearance: Appearance;
  notifications: Record<NotificationCategory, boolean>;
}

export const defaultPreferences: Preferences = {
  version: 1,
  general: {
    language: 'en', region: 'en-IN', timezone: 'Asia/Kolkata', numberStyle: 'indian', currency: 'INR',
    dataMode: 'demo', startup: 'markets', asset: '', timeframe: 'workspace',
  },
  appearance: defaultAppearance,
  notifications: { application: true, workspace: true, 'data-health': true },
};

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
type Check = (value: unknown) => boolean;
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const oneOf = (options: readonly unknown[]) => (value: unknown) => options.includes(value);
const range = (min: number, max: number, step = 1) => (value: unknown) =>
  typeof value === 'number' && value >= min && value <= max && (value - min) % step === 0;
const shape = (checks: Record<string, Check>) => (value: unknown) =>
  record(value) && Object.keys(value).length === Object.keys(checks).length
  && Object.entries(checks).every(([key, validate]) => Object.hasOwn(value, key) && validate(value[key]));
const colors: Check = value => record(value) && Object.entries(value).every(([key, color]) =>
  oneOf(colorRoles)(key) && typeof color === 'string' && colorFormat.test(color));

export const validAppearance = (value: unknown): value is Appearance => shape({
  mode: oneOf(themes), preset: oneOf(themePresets), colors: shape({ light: colors, dark: colors }),
  heading: oneOf(headingFonts), subheading: oneOf(fontFamilies), body: oneOf(['jakarta', 'inter', 'system']),
  ui: range(12, 20), content: range(12, 22), chart: range(10, 18), scale: range(85, 125, 5),
  density: oneOf(densities), contrast: oneOf(contrasts), motion: oneOf(motionOptions), fullWidth: oneOf([true, false]),
})(value);

export const validPreferences = (value: unknown): value is Preferences => shape({
  version: oneOf([1]), appearance: validAppearance,
  general: shape({
    language: oneOf([...locales, 'auto']), region: oneOf(displayRegions), timezone: oneOf(timezones),
    numberStyle: oneOf(['indian', 'international']), currency: oneOf(['USD', 'INR']), dataMode: oneOf(['demo', 'empty']),
    startup: oneOf(startupPages), asset: oneOf(preferredAssets), timeframe: oneOf(['workspace', ...timeframes]),
  }),
  notifications: shape({ application: oneOf([true, false]), workspace: oneOf([true, false]), 'data-health': oneOf([true, false]) }),
})(value);

export type PreferenceIssue = 'invalid' | 'newer' | 'oversized' | 'storage';
export type PreferenceSaveStatus = 'saved' | 'recovered' | 'read-blocked' | 'blocked' | 'write-failed';
export interface PreferenceSaveResult {
  ok: boolean;
  status: PreferenceSaveStatus;
  issue?: PreferenceIssue;
}
export interface PreferenceLoadResult {
  value: Preferences;
  issue?: PreferenceIssue;
  raw?: string | null;
}

function classifyOversizedPreference(raw: string): 'newer' | 'oversized' {
  const limit = Math.min(raw.length, maxPreferenceBytes);
  let index = 0;
  while (index < limit && /\s/.test(raw[index])) index++;
  if (raw[index] !== '{') return 'oversized';
  let depth = 0;
  let inString = false;
  let escaped = false;
  let keyStart = -1;
  let expectColon = false;
  let expectVersion = false;
  for (; index < limit; index++) {
    const ch = raw[index];
    if (inString) {
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === '"') {
        inString = false;
        if (depth === 1 && keyStart >= 0) {
          expectColon = raw.slice(keyStart, index) === 'version';
          keyStart = -1;
        }
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      if (depth === 1 && !expectColon && !expectVersion) keyStart = index + 1;
      else { expectColon = false; expectVersion = false; }
      continue;
    }
    if (expectColon) {
      if (/\s/.test(ch)) continue;
      if (ch === ':') { expectColon = false; expectVersion = true; continue; }
      expectColon = false;
    }
    if (expectVersion) {
      if (/\s/.test(ch)) continue;
      const match = /^([0-9]+(?:\.[0-9]+)?)/.exec(raw.slice(index, Math.min(limit, index + 32)));
      if (match) {
        const version = Number(match[1]);
        if (Number.isFinite(version) && version > 1) return 'newer';
      }
      expectVersion = false;
    }
    if (ch === '{' || ch === '[') depth++;
    else if (ch === '}' || ch === ']') { depth--; if (depth <= 0) break; }
  }
  return 'oversized';
}

function classifyRawPreference(raw: string | null): { value?: Preferences; issue?: PreferenceIssue } {
  if (raw === null) return {};
  if (raw.length > maxPreferenceBytes) return { issue: classifyOversizedPreference(raw) };
  try {
    const saved: unknown = JSON.parse(raw);
    if (validPreferences(saved)) return { value: saved };
    if (record(saved) && typeof saved.version === 'number' && saved.version > 1) return { issue: 'newer' };
  } catch { return { issue: 'invalid' }; }
  return { issue: 'invalid' };
}

export function inspectPreferences(storage: StoragePort): PreferenceLoadResult {
  const value = structuredClone(defaultPreferences);
  let raw: string | null;
  try {
    raw = storage.getItem(preferencesKey);
    if (raw === null) {
      const theme = storage.getItem('optionpilot.theme');
      const mode = storage.getItem('optionpilot.platform.data-mode.v1');
      if (theme === 'dark' || theme === 'light') value.appearance.mode = theme;
      if (mode === 'empty') value.general.dataMode = mode;
      return { value, raw: null };
    }
  } catch { return { value, issue: 'storage' }; }
  const classified = classifyRawPreference(raw);
  return { value: classified.value ?? value, ...(classified.issue && { issue: classified.issue }), raw };
}

export function loadPreferences(storage: StoragePort): { value: Preferences; issue?: PreferenceIssue } {
  const { value, issue } = inspectPreferences(storage);
  return issue ? { value, issue } : { value };
}

function readConsistentRaw(storage: StoragePort, expectedRaw: string | null): { ok: true } | { ok: false; result: PreferenceSaveResult } {
  let current: string | null;
  try {
    current = storage.getItem(preferencesKey);
  } catch {
    return { ok: false, result: { ok: false, status: 'read-blocked', issue: 'storage' } };
  }
  if (current !== expectedRaw) {
    const { issue } = classifyRawPreference(current);
    return { ok: false, result: { ok: false, status: 'blocked', ...(issue && { issue }) } };
  }
  return { ok: true };
}

export function savePreferencesResult(
  storage: StoragePort,
  value: Preferences,
  recover = false,
  expectedRaw?: string | null,
): PreferenceSaveResult {
  if (!validPreferences(value)) return { ok: false, status: 'blocked' };
  let initialRaw: string | null;
  try {
    initialRaw = storage.getItem(preferencesKey);
  } catch {
    return { ok: false, status: 'read-blocked', issue: 'storage' };
  }
  const { issue } = classifyRawPreference(initialRaw);
  if (expectedRaw !== undefined && initialRaw !== expectedRaw) {
    return { ok: false, status: 'blocked', ...(issue && { issue }) };
  }
  if (issue && !(issue === 'invalid' && recover)) {
    return { ok: false, status: 'blocked', issue };
  }
  if (recover && issue === 'invalid') {
    const beforeBackup = readConsistentRaw(storage, initialRaw);
    if (!beforeBackup.ok) return beforeBackup.result;
    try {
      storage.setItem(preferencesKey + '.recovery', initialRaw!);
    } catch {
      return { ok: false, status: 'write-failed', issue: 'invalid' };
    }
    const beforeReplace = readConsistentRaw(storage, initialRaw);
    if (!beforeReplace.ok) return beforeReplace.result;
    try {
      storage.setItem(preferencesKey, JSON.stringify(value));
      return { ok: true, status: 'recovered' };
    } catch {
      return { ok: false, status: 'write-failed', issue: 'invalid' };
    }
  }
  try {
    storage.setItem(preferencesKey, JSON.stringify(value));
    return { ok: true, status: 'saved' };
  } catch {
    return { ok: false, status: 'write-failed' };
  }
}

export function savePreferences(storage: StoragePort, value: Preferences, recover = false) {
  return savePreferencesResult(storage, value, recover).ok;
}

export function localeFor(language: GeneralPreferences['language'], preferred: readonly string[]): Locale {
  if (language !== 'auto') return language;
  for (const tag of preferred) {
    const [base] = tag.toLowerCase().split('-');
    if (base === 'pa' && !/(?:^|-)arab(?:-|$)|(?:^|-)pk$/i.test(tag)) return 'pa-IN';
    if (base === 'en' || base === 'hi' || base === 'mr') return base;
  }
  return 'en';
}
