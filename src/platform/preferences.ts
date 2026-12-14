export type Theme = 'light' | 'dark' | 'system';
export type DataMode = 'demo' | 'empty';

export function readPreference<T extends string>(key: string, values: readonly T[], fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return values.find(value => value === saved) ?? fallback;
  } catch {
    return fallback;
  }
}

export const themes = ['light', 'dark', 'system'] as const;

export function readTheme(): Theme {
  return readPreference('optionpilot.theme', themes, 'system');
}
