import { useCallback } from 'react';
import { usePreferences } from './PreferencesProvider';
import { messages } from './translations/messages';
import type { Locale } from './userPreferences';

export type MessageParams = Record<string, string | number>;
export type Translate = (key: string, params?: MessageParams) => string;
const index = { hi: 0, mr: 1, 'pa-IN': 2 } as const;
const reported = new Set<string>();
const knownAliases = new Map(Object.keys(messages).map(key => [key.toLowerCase(), key]));
const controls = [
  [/^Search indicators for (.+)$/, 'Search indicators for {name}', 'name'],
  [/^Chart settings for (.+)$/, 'Chart settings for {name}', 'name'],
  [/^Expand (.+) chart$/, 'Expand {name} chart', 'name'],
  [/^Reset individual overrides for (.+)$/, 'Reset individual overrides for {name}', 'name'],
  [/^Close (.+)$/, 'Close {title}', 'title'],
  [/^Search (.+)$/, 'Search {name}', 'name'],
  [/^Maximize (.+)$/, 'Maximize {name}', 'name'],
  [/^Minimize (.+)$/, 'Minimize {name}', 'name'],
  [/^Hide pane for (.+)$/, 'Hide pane for {name}', 'name'],
  [/^Hide (.+)$/, 'Hide {name}', 'name'],
  [/^Restore (.+)$/, 'Restore {name}', 'name'],
  [/^Remove (.+)$/, 'Remove {name}', 'name'],
  [/^Show (.+)$/, 'Show {name}', 'name'],
  [/^Add graph for (.+)$/, 'Add graph for {name}', 'name'],
  [/^Attach pane for (.+)$/, 'Attach pane for {name}', 'name'],
  [/^Save (.+)$/, 'Save {name}', 'name'],
  [/^Actions for (.+)$/, 'Actions for {name}', 'name'],
  [/^(.+) settings$/, '{name} settings', 'name'],
  [/^(.+) actions$/, '{name} actions', 'name'],
  [/^(.+) chart type$/, '{name} chart type', 'name'],
  [/^(.+) chart timeframe$/, '{name} chart timeframe', 'name'],
  [/^(.+) interval preference$/, '{name} interval preference', 'name'],
  [/^(.+) overlay colour$/, '{name} overlay colour', 'name'],
  [/^(.+) overlay period$/, '{name} overlay period', 'name'],
  [/^(.+) pane height$/, '{name} pane height', 'name'],
  [/^(.+) colour$/, '{name} colour', 'name'],
  [/^(.+) planned analysis period$/, '{name} planned analysis period', 'name'],
  [/^(.+) overflow$/, '{name} overflow', 'name'],
  [/^(.+) menu$/, '{name} menu', 'name'],
  [/^Move (.+) up$/, 'Move {name} up', 'name'],
  [/^Move (.+) down$/, 'Move {name} down', 'name'],
  [/^Current (.+)$/, 'Current {name}', 'name'],
  [/^(\d+) configured$/, '{name} configured', 'name'],
  [/^(\d+) saved-plan record\(s\) could not be decoded\. They are preserved when valid plans are changed; clear calculator data only if you intend to remove them\.$/,
    '{count} saved-plan record(s) could not be decoded. They are preserved when valid plans are changed; clear calculator data only if you intend to remove them.', 'count'],
  [/^(.+) individual timeframe$/, '{name} individual timeframe', 'name'],
  [/^(.+) timeframe$/, '{name} timeframe', 'name'],
  [/^(.+) low$/, '{label} low', 'label'],
  [/^(.+) high$/, '{label} high', 'label'],
  [/^Low (.+)$/, 'Low {label}', 'label'],
  [/^High (.+)$/, 'High {label}', 'label'],
  [/^(.+) chart$/, '{name} chart', 'name'],
  [/^Enter a positive (.+)\.$/, 'Enter a positive {field}.', 'field'],
  [/^The (.+) must be finite and positive\.$/, 'The {field} must be finite and positive.', 'field'],
  [/^Enter (.+) \(zero is allowed where applicable\)\.$/, 'Enter {field} (zero is allowed where applicable).', 'field'],
  [/^The (.+) must be finite and nonnegative\.$/, 'The {field} must be finite and nonnegative.', 'field'],
  [/^(.+): high must be at least low\.$/, '{field}: high must be at least low.', 'field'],
  [/^(.+) must be blank or finite and nonnegative\.$/, '{field} must be blank or finite and nonnegative.', 'field'],
  [/^(TP|SL) IV change must be finite and produce nonnegative volatility\.$/, '{leg} IV change must be finite and produce nonnegative volatility.', 'leg'],
] as const;

export function controlLabel(t: Translate, label: string) {
  if (Object.hasOwn(messages, label)) return t(label);
  for (const [pattern, key, name] of controls) {
    const match = pattern.exec(label);
    if (match) {
      const original = knownAliases.get(match[1].toLowerCase()) ?? match[1];
      const localized = Object.hasOwn(messages, original) ? t(original) : match[1];
      return t(key, { [name]: localized === original ? match[1] : localized });
    }
  }
  return t(label);
}

export function translate(locale: Locale, key: string, params: MessageParams = {}) {
  const translations = Object.hasOwn(messages, key) ? messages[key] : undefined;
  if (import.meta.env.DEV && locale !== 'en' && !translations && !reported.has(key)) {
    reported.add(key);
    console.debug('OptionPilot translation missing:', key);
  }
  const value = locale === 'en' ? key : translations?.[index[locale]] ?? key;
  return value.replace(/\{(\w+)\}/g, (token, name: string) => Object.hasOwn(params, name) ? String(params[name]) : token);
}

export function useT(): Translate {
  const { locale } = usePreferences();
  return useCallback((key, params) => translate(locale, key, params), [locale]);
}
