import { afterEach, describe, expect, it, vi } from 'vitest';
import { chartNumberFormat, indicatorUnit, makeFinancialFormat, metricUnit } from '../src/platform/financialFormat';
import { controlLabel, translate } from '../src/platform/i18n';
import { addNotification, emptyProfile, maxNotifications, parsePreferenceFile, storageOverview, validProfile } from '../src/platform/localRecords';
import type { LocalNotification } from '../src/platform/localRecords';
import { colorMode, contrastRatio, defaultAppearance, paletteFor, readableForeground, themeStyle } from '../src/platform/theme';
import { defaultPreferences, loadPreferences, localeFor, maxPreferenceBytes, preferencesKey, savePreferences, savePreferencesResult } from '../src/platform/userPreferences';
import { makeDisplayTime } from '../src/platform/displayTime';
import { messages } from '../src/platform/translations/messages';

afterEach(() => localStorage.clear());

describe('Increment 1C preferences', () => {
  it('reads and migrates the legacy preferences without modifying legacy or unrelated keys', () => {
    localStorage.setItem('optionpilot.theme', 'dark');
    localStorage.setItem('optionpilot.platform.data-mode.v1', 'empty');
    localStorage.setItem('optionpilot.calculator.saved.v3', '{"preserve":"calculator"}');
    const migrated = loadPreferences(localStorage);
    expect(migrated.value.appearance.mode).toBe('dark');
    expect(migrated.value.general.dataMode).toBe('empty');
    expect(savePreferences(localStorage, migrated.value)).toBe(true);
    expect(loadPreferences(localStorage)).toEqual(migrated);
    expect(localStorage.getItem('optionpilot.theme')).toBe('dark');
    expect(localStorage.getItem('optionpilot.calculator.saved.v3')).toBe('{"preserve":"calculator"}');
  });

  it('preserves corrupt and forward records during normal writes and quota failures', () => {
    localStorage.setItem(preferencesKey, '{broken');
    expect(loadPreferences(localStorage).issue).toBe('invalid');
    expect(savePreferences(localStorage, defaultPreferences)).toBe(false);
    expect(localStorage.getItem(preferencesKey)).toBe('{broken');
    expect(savePreferences(localStorage, defaultPreferences, true)).toBe(true);
    expect(localStorage.getItem(preferencesKey + '.recovery')).toBe('{broken');
    localStorage.setItem(preferencesKey, '{"version":2}');
    expect(loadPreferences(localStorage).issue).toBe('newer');
    expect(savePreferences(localStorage, defaultPreferences, true)).toBe(false);
    expect(localStorage.getItem(preferencesKey)).toBe('{"version":2}');
    const blocked = { getItem: () => null, setItem: vi.fn(() => { throw new Error('quota'); }) };
    expect(savePreferences(blocked, defaultPreferences)).toBe(false);
    expect(blocked.setItem).toHaveBeenCalledTimes(1);
  });

  it('preserves oversized future-version and unclassifiable records across edits and recovery attempts', () => {
    const exactValid = JSON.stringify(defaultPreferences).padEnd(maxPreferenceBytes, ' ');
    localStorage.setItem(preferencesKey, exactValid);
    expect(loadPreferences(localStorage).issue).toBeUndefined();

    const oversizedFuture = JSON.stringify({ version: 2, payload: 'x'.repeat(maxPreferenceBytes) });
    expect(oversizedFuture.length).toBeGreaterThan(maxPreferenceBytes);
    localStorage.setItem(preferencesKey, oversizedFuture);
    expect(loadPreferences(localStorage).issue).toBe('newer');
    expect(savePreferences(localStorage, defaultPreferences, false)).toBe(false);
    expect(savePreferences(localStorage, defaultPreferences, true)).toBe(false);
    expect(localStorage.getItem(preferencesKey)).toBe(oversizedFuture);
    expect(localStorage.getItem(preferencesKey + '.recovery')).toBeNull();

    const oversizedCorrupt = '{broken' + 'x'.repeat(maxPreferenceBytes);
    localStorage.setItem(preferencesKey, oversizedCorrupt);
    expect(loadPreferences(localStorage).issue).toBe('oversized');
    expect(savePreferences(localStorage, defaultPreferences, false)).toBe(false);
    expect(savePreferences(localStorage, defaultPreferences, true)).toBe(false);
    expect(localStorage.getItem(preferencesKey)).toBe(oversizedCorrupt);
    expect(localStorage.getItem(preferencesKey + '.recovery')).toBeNull();
  });

  it('AUD-012: enforces recovery consistency and typed storage outcomes across concurrent changes and failures', () => {
    const makeMockStorage = (reads: Array<string | null | Error>, failKey?: string) => {
      const written = new Map<string, string>();
      let readIdx = 0;
      return {
        written,
        getItem: vi.fn((key: string) => {
          if (key !== preferencesKey) return written.get(key) ?? null;
          const next = reads[Math.min(readIdx, reads.length - 1)];
          readIdx++;
          if (next instanceof Error) throw next;
          return next;
        }),
        setItem: vi.fn((key: string, val: string) => {
          if (failKey && key === failKey) throw new DOMException('QuotaExceededError', 'QuotaExceededError');
          written.set(key, val);
        }),
      };
    };

    // 1. Stable corrupt-record recovery
    const stable = makeMockStorage(['{corrupt', '{corrupt', '{corrupt']);
    expect(savePreferencesResult(stable, defaultPreferences, true).status).toBe('recovered');
    expect(stable.written.get(preferencesKey + '.recovery')).toBe('{corrupt');
    expect(stable.written.get(preferencesKey)).toBe(JSON.stringify(defaultPreferences));

    // 2. Corrupt-to-newer record change (Codex sequence)
    const toNewer = makeMockStorage(['{corrupt', '{"version":2}']);
    expect(savePreferencesResult(toNewer, defaultPreferences, true).status).toBe('blocked');
    expect(toNewer.setItem).not.toHaveBeenCalled();

    // 3. Corrupt-to-oversized record change
    const oversized = '{broken' + 'x'.repeat(maxPreferenceBytes);
    const toOversized = makeMockStorage(['{corrupt', oversized]);
    expect(savePreferencesResult(toOversized, defaultPreferences, true).status).toBe('blocked');
    expect(toOversized.setItem).not.toHaveBeenCalled();

    // 4. Corrupt-to-valid record change
    const toValid = makeMockStorage(['{corrupt', JSON.stringify(defaultPreferences)]);
    expect(savePreferencesResult(toValid, defaultPreferences, true).status).toBe('blocked');
    expect(toValid.setItem).not.toHaveBeenCalled();

    // 5. Record change after backup but before replacement
    const afterBackup = makeMockStorage(['{corrupt', '{corrupt', '{"version":2}']);
    expect(savePreferencesResult(afterBackup, defaultPreferences, true).status).toBe('blocked');
    expect(afterBackup.written.has(preferencesKey)).toBe(false);

    // 6. Read failure during recovery
    const readFail = makeMockStorage(['{corrupt', new Error('storage read failed')]);
    expect(savePreferencesResult(readFail, defaultPreferences, true).status).toBe('read-blocked');
    expect(readFail.setItem).not.toHaveBeenCalled();

    // 7. Backup write failure prevents active-record replacement
    const backupFail = makeMockStorage(['{corrupt', '{corrupt', '{corrupt'], preferencesKey + '.recovery');
    expect(savePreferencesResult(backupFail, defaultPreferences, true).status).toBe('write-failed');
    expect(backupFail.written.has(preferencesKey)).toBe(false);

    // 8. Active-record write failure
    const activeFail = makeMockStorage(['{corrupt', '{corrupt', '{corrupt'], preferencesKey);
    expect(savePreferencesResult(activeFail, defaultPreferences, true).status).toBe('write-failed');
    expect(activeFail.written.get(preferencesKey + '.recovery')).toBe('{corrupt');
  });

  it('validates complete import, subset import, numeric bounds, field names and colors', () => {
    const raw = JSON.stringify(defaultPreferences);
    expect(parsePreferenceFile(raw)?.kind).toBe('preferences');
    expect(parsePreferenceFile(JSON.stringify({ version: 1, appearance: defaultAppearance }))?.kind).toBe('theme');
    expect(parsePreferenceFile(raw.replace('"scale":100', '"scale":103'))).toBeUndefined();
    expect(parsePreferenceFile(raw.replace('"light":{}', '"light":{"card":"url(https://example.test)"}'))).toBeUndefined();
    expect(parsePreferenceFile(raw.replace('"scale":100', '"scale":100,"customCss":"*{}"'))).toBeUndefined();
    expect(parsePreferenceFile(raw + ' '.repeat(32_768))).toBeUndefined();
  });

  it('keeps mode overrides independent and applies font scaling once', () => {
    const appearance = { ...defaultAppearance, scale: 125, chart: 16, colors: { light: { card: '#121212' }, dark: { card: '#f4f4f4' } } };
    expect(colorMode(appearance, false)).toBe('light');
    expect(colorMode(appearance, true)).toBe('dark');
    expect(paletteFor(appearance, 'light').card).toBe('#121212');
    expect(paletteFor(appearance, 'dark').card).toBe('#f4f4f4');
    expect(themeStyle(appearance, 'dark')).toMatchObject({ '--op-font-scale': 1.25, '--op-chart-base': '16px' });
    expect(contrastRatio('#777777', readableForeground('#777777', '#888888'))).toBeGreaterThanOrEqual(4.5);
    expect(themeStyle(defaultAppearance, 'light')).toMatchObject({ '--op-font-heading': expect.stringContaining('Plus Jakarta Sans') });
    expect(themeStyle({ ...defaultAppearance, preset: 'royal-dark' }, 'dark'))
      .toMatchObject({ '--op-font-heading': expect.stringContaining('Bodoni Moda') });
    expect(themeStyle({ ...defaultAppearance, preset: 'royal-dark', heading: 'inter' }, 'dark'))
      .toMatchObject({ '--op-font-heading': expect.stringContaining('Inter Variable') });
  });

  it('matches supported browser locales and supplies script text and interpolation for every catalog row', () => {
    expect(localeFor('auto', ['pa-Arab-PK', 'mr-IN'])).toBe('mr');
    expect(localeFor('auto', ['pa-Guru-IN', 'en'])).toBe('pa-IN');
    expect(localeFor('auto', ['de-DE'])).toBe('en');
    expect(translate('hi', 'Workspace {id}', { id: '1A' })).toBe('कार्यस्थल 1A');
    expect(controlLabel((key, params) => translate('pa-IN', key, params), 'Search indicators for Bitcoin price'))
      .toBe('ਬਿਟਕੋਇਨ ਦੀ ਕੀਮਤ ਲਈ ਸੰਕੇਤਕ ਖੋਜੋ');
    expect(controlLabel((key, params) => translate('en', key, params), 'Chart settings for Bitcoin price'))
      .toBe('Chart settings for Bitcoin price');
    for (const [key, translations] of Object.entries(messages)) {
      const variables = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(match => match[0]).sort();
      expect(translations[0], key).toMatch(/[\u0900-\u097f]/);
      expect(translations[1], key).toMatch(/[\u0900-\u097f]/);
      expect(translations[2], key).toMatch(/[\u0a00-\u0a7f]/);
      translations.forEach(value => expect(variables(value), key).toEqual(variables(key)));
    }
  });

  it('isolates rendered timezone and locale from source timestamps and numeric values', () => {
    const time = Date.UTC(2026, 0, 1, 12);
    const indianTime = makeDisplayTime(defaultPreferences.general);
    const utc = makeDisplayTime({ region: 'en-IN', timezone: 'UTC' });
    expect(indianTime.full(time)).toMatch(/IST$/);
    expect(utc.full(time)).toMatch(/UTC$/);
    expect(indianTime.time(time)).toBe('17:30');
    expect(utc.time(time)).toBe('12:00');
    expect(makeFinancialFormat()(1234567.125, { kind: 'price' }, { exact: true })).toBe('12,34,567.125');
    expect(makeFinancialFormat({ ...defaultPreferences.general, numberStyle: 'international' })(1234567, { kind: 'count' })).toBe('1,234,567');
  });

  it('formats funding and oscillator units once and shares indicator precision between chart modes', () => {
    const format = makeFinancialFormat();
    expect(format(null, { kind: 'count' })).toBe('—');
    expect(format(0, { kind: 'count' }, { signed: true })).toBe('0');
    expect(format(.000014, metricUnit({ id: 'funding', unit: '%' }), { showUnit: true })).toBe('0.000014%');
    expect(format(1e9, { kind: 'quantity' }, { compact: true })).not.toMatch(/KCr/);
    expect(format(35_400_000_000, { kind: 'price' }, { compact: true })).toBe('3,540 Cr');
    expect(format(-35_400_000_000, { kind: 'price' }, { compact: true })).toBe('-3,540 Cr');
    expect(chartNumberFormat(format, indicatorUnit('RSI')).formatter(52.572)).toBe('52.57');
    expect(chartNumberFormat(format, metricUnit({ id: 'indicator:rsi', study: 'RSI' })).formatter(52.572)).toBe('52.57');
    expect(chartNumberFormat(format, indicatorUnit('Funding')).formatter(.000014)).toBe('0.000014%');
  });

  it('deduplicates and bounds actual local events, limits profile payloads and counts only app storage', () => {
    let history: LocalNotification[] = [];
    for (let index = 0; index < 45; index++) history = addNotification(history, 'profile-saved', index * 60_000, String(index));
    expect(history).toHaveLength(maxNotifications);
    expect(addNotification(history, 'profile-saved', history[0].at + 100, 'duplicate')).toBe(history);
    expect(validProfile({ ...emptyProfile, handle: 'नाम' })).toBe(true);
    expect(validProfile({ ...emptyProfile, avatar: 'data:image/svg+xml;base64,Zg==' })).toBe(false);
    expect(validProfile({ ...emptyProfile, avatar: 'https://example.test/user' })).toBe(false);
    localStorage.setItem('other.app', 'untouched');
    localStorage.setItem('optionpilot.example', 'test');
    expect(storageOverview()).toEqual({ keys: 1, bytes: ('optionpilot.example'.length + 4) * 2 });
  });
});
