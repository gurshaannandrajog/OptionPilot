import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { usePreferences } from './PreferencesProvider';
import { addNotification, emptyProfile, eventMessages, notificationsKey, profileKey, readStored, validNotifications, validProfile } from './localRecords';
import type { EventCode, LocalNotification, Profile } from './localRecords';

interface LocalRecords {
  profile: Profile;
  profileIssue?: boolean;
  notifications: LocalNotification[];
  notificationIssue?: boolean;
  saveProfile: (profile: Profile, reset?: boolean) => boolean;
  notify: (code: EventCode) => void;
  changeNotifications: (change: (entries: LocalNotification[]) => LocalNotification[]) => void;
}

const Context = createContext<LocalRecords>({
  profile: emptyProfile, notifications: [], saveProfile: () => false, notify: () => {}, changeNotifications: () => {},
});

const readProfile = () => readStored(profileKey, emptyProfile as Profile, validProfile);
const readNotifications = () => readStored(notificationsKey, [], validNotifications);

export function LocalRecordsProvider({ children }: { children: ReactNode }) {
  const { preferences, issue, failed } = usePreferences();
  const [profile, setProfile] = useState(readProfile);
  const [notifications, setNotifications] = useState(readNotifications);
  const notificationsRef = useRef(notifications);
  notificationsRef.current = notifications;

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (!event.key || event.key === profileKey) setProfile(readProfile());
      if (!event.key || event.key === notificationsKey) setNotifications(readNotifications());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const changeNotifications = useCallback((change: (entries: LocalNotification[]) => LocalNotification[]) => {
    const stored = readNotifications();
    const current = stored.failed || notificationsRef.current.failed ? notificationsRef.current.value : stored.value;
    const next = change(current);
    if (next === current) return;
    try {
      if (stored.failed || notificationsRef.current.failed) {
        const updated = { value: next, failed: true as const };
        notificationsRef.current = updated;
        setNotifications(updated);
        return;
      }
      localStorage.setItem(notificationsKey, JSON.stringify(next));
      const updated = { value: next };
      notificationsRef.current = updated;
      setNotifications(updated);
    } catch {
      const updated = { value: next, failed: true as const };
      notificationsRef.current = updated;
      setNotifications(updated);
    }
  }, []);
  const notify = useCallback((code: EventCode) => {
    if (!preferences.notifications[eventMessages[code].category]) return;
    changeNotifications(entries => addNotification(entries, code, Date.now(), globalThis.crypto.randomUUID()));
  }, [changeNotifications, preferences.notifications]);

  useEffect(() => {
    if (failed) notify('settings-storage');
    if (issue === 'storage') notify('settings-unavailable');
    else if (issue === 'invalid') notify('settings-read');
    else if (issue === 'newer') notify('settings-version');
    else if (issue === 'oversized') notify('settings-oversized');
  }, [issue, failed, notify]);

  const state = useMemo<LocalRecords>(() => ({
    profile: profile.value, profileIssue: profile.failed, notifications: notifications.value, notificationIssue: notifications.failed,
    notify, changeNotifications,
    saveProfile(next, reset) {
      if (!validProfile(next) || (!reset && readProfile().failed)) return false;
      try {
        if (reset) localStorage.removeItem(profileKey);
        else localStorage.setItem(profileKey, JSON.stringify(next));
        setProfile({ value: next });
        if (!reset) notify('profile-saved');
        return true;
      } catch { setProfile(previous => ({ ...previous, failed: true })); return false; }
    },
  }), [changeNotifications, notifications, notify, profile]);

  return <Context.Provider value={state}>{children}</Context.Provider>;
}

export const useLocalRecords = () => useContext(Context);
