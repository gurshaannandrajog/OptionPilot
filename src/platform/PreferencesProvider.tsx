import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { colorMode } from './theme';
import type { ColorMode } from './theme';
import { defaultPreferences, inspectPreferences, localeFor, preferencesKey, savePreferencesResult } from './userPreferences';
import type { Locale, PreferenceLoadResult, Preferences } from './userPreferences';

function useMedia(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const media = window.matchMedia?.(query);
    if (!media) return;
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
}

interface PreferenceContext {
  preferences: Preferences;
  locale: Locale;
  mode: ColorMode;
  reducedMotion: boolean;
  issue?: PreferenceLoadResult['issue'];
  failed?: boolean;
  blockedWrite?: boolean;
  update: (change: (previous: Preferences) => Preferences, recover?: boolean) => boolean;
}

const Context = createContext<PreferenceContext>({
  preferences: defaultPreferences, locale: 'en', mode: 'light', reducedMotion: false, update: () => false,
});

function browserPreferences(): PreferenceLoadResult {
  try { return inspectPreferences(window.localStorage); }
  catch { return { value: structuredClone(defaultPreferences), issue: 'storage' as const }; }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(browserPreferences);
  const [failed, setFailed] = useState(false);
  const [blockedWrite, setBlockedWrite] = useState(false);
  const [preferred, setPreferred] = useState(() => navigator.languages);
  const systemDark = useMedia('(prefers-color-scheme: dark)');
  const systemReduced = useMedia('(prefers-reduced-motion: reduce)');
  const { value: preferences, issue } = state;
  const mode = colorMode(preferences.appearance, systemDark);
  const motion = preferences.appearance.motion;
  const reducedMotion = motion === 'on' || (motion === 'system' && systemReduced);
  const locale = localeFor(preferences.general.language, preferred);

  useEffect(() => {
    function synchronize(event: StorageEvent) {
      if (event.key === null || event.key === preferencesKey) setState(browserPreferences());
    }
    function languageChanged() { setPreferred(navigator.languages); }
    window.addEventListener('storage', synchronize);
    window.addEventListener('languagechange', languageChanged);
    return () => {
      window.removeEventListener('storage', synchronize);
      window.removeEventListener('languagechange', languageChanged);
    };
  }, []);

  useEffect(() => {
    const original = document.documentElement.lang;
    document.documentElement.lang = locale;
    return () => { document.documentElement.lang = original; };
  }, [locale]);

  const context = useMemo<PreferenceContext>(() => ({
    preferences, locale, mode, reducedMotion, issue, failed, blockedWrite,
    update(change, recover) {
      const latest = browserPreferences();
      const next = change(latest.value);
      if (latest.issue === 'storage') {
        setFailed(false);
        setBlockedWrite(false);
        if (latest.issue !== issue) setState(latest);
        return false;
      }
      if (latest.issue === 'newer' || latest.issue === 'oversized' || (latest.issue === 'invalid' && !recover)) {
        setBlockedWrite(true);
        setFailed(false);
        if (latest.issue !== issue) setState(latest);
        return false;
      }
      let storage: Storage;
      try {
        storage = window.localStorage;
      } catch {
        setFailed(false);
        setBlockedWrite(false);
        setState({ value: structuredClone(defaultPreferences), issue: 'storage' });
        return false;
      }
      const outcome = savePreferencesResult(storage, next, recover, latest.raw);
      if (outcome.status === 'saved' || outcome.status === 'recovered') {
        setState({ value: next, raw: JSON.stringify(next) });
        setFailed(false);
        setBlockedWrite(false);
        return true;
      }
      if (outcome.status === 'read-blocked') {
        setState({ value: structuredClone(defaultPreferences), issue: 'storage' });
        setFailed(false);
        setBlockedWrite(false);
        return false;
      }
      if (outcome.status === 'blocked') {
        setState(browserPreferences());
        setBlockedWrite(true);
        setFailed(false);
        return false;
      }
      setFailed(true);
      setBlockedWrite(false);
      if (latest.issue !== issue) setState(latest);
      return false;
    },
  }), [preferences, locale, mode, reducedMotion, issue, failed, blockedWrite]);
  return <Context.Provider value={context}>{children}</Context.Provider>;
}

export const usePreferences = () => useContext(Context);
