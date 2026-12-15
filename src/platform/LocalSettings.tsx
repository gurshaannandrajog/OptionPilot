import { useRef, useState } from 'react';
import { Bell, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { Modal } from './Modal';
import { useLocalRecords } from './LocalRecordsProvider';
import { avatarTypes, emptyProfile, eventMessages, parsePreferenceFile, resizeAvatar, storageOverview, validProfile } from './localRecords';
import type { Profile } from './localRecords';
import { usePreferences } from './PreferencesProvider';
import { defaultPreferences, maxPreferenceBytes, notificationCategories } from './userPreferences';
import { makeDisplayTime } from './displayTime';
import { useT } from './i18n';

const categoryLabels = {
  application: 'Application notices', workspace: 'Workspace and storage', 'data-health': 'Data availability',
};

export function NotificationSettings() {
  const t = useT();
  const { preferences, update } = usePreferences();
  return <>
    <p>{t('Receive notices from this browser as you use OptionPilot.')}</p>
    {notificationCategories.map(category => <label className="op-setting-row" id={'setting-notification-' + category} tabIndex={-1} key={category}>
      <span>{t(categoryLabels[category])}</span>
      <select value={preferences.notifications[category] ? 'in-app' : 'off'} onChange={event => {
        const enabled = event.target.value === 'in-app';
        update(previous => ({ ...previous, notifications: { ...previous.notifications, [category]: enabled } }));
      }}><option value="in-app">{t('In-app')}</option><option value="off">{t('Off')}</option></select>
    </label>)}
    <Link to="/alerts">{t('Open notification center')}</Link>
  </>;
}

export function NotificationLink() {
  const t = useT();
  const { notifications } = useLocalRecords();
  const unread = notifications.filter(item => !item.read).length;
  return <Link to="/alerts" className="op-icon op-bell" aria-label={unread ? t('Notifications ({count} unread)', { count: unread }) : t('Notifications')}>
    <Bell size={17} aria-hidden="true" />{unread > 0 && <span aria-hidden="true">{unread}</span>}
  </Link>;
}

export function NotificationCenter() {
  const t = useT();
  const { notifications, changeNotifications, notificationIssue } = useLocalRecords();
  const { preferences: { general } } = usePreferences();
  const dates = makeDisplayTime(general);
  return <section className="op-placeholder op-home op-notifications">
    <div className="op-actions">
      <button disabled={!notifications.some(item => !item.read)} onClick={() => changeNotifications(entries =>
        entries.map(entry => ({ ...entry, read: true })))}>{t('Mark all as read')}</button>
      <Link to="/settings/notifications">{t('Notification settings')}</Link>
    </div>
    {notificationIssue && <p role="status">{t('Notification history could not be saved or read.')}</p>}
    {notifications.length === 0 && <p>{t('No notifications yet.')}</p>}
    <ul>{notifications.map(entry => {
      const event = eventMessages[entry.code];
      return <li key={entry.id}>
        <p><strong>{t(categoryLabels[event.category])}</strong> · <time dateTime={new Date(entry.at).toISOString()}>{dates.full(entry.at)}</time></p>
        <p>{t(event.message)}</p>
        <div className="op-actions">
          {entry.read ? <small>{t('Read')}</small> : <button onClick={() => changeNotifications(entries =>
            entries.map(item => item.id === entry.id ? { ...item, read: true } : item))}>{t('Mark as read')}</button>}
          <button onClick={() => changeNotifications(entries => entries.filter(item => item.id !== entry.id))}>{t('Dismiss')}</button>
        </div>
      </li>;
    })}</ul>
  </section>;
}

export function Avatar({ profile }: { profile: Profile }) {
  const initials = profile.name.trim().split(/\s+/).slice(0, 2).map(word => [...word][0]).join('');
  return <span className="op-avatar" aria-hidden="true">
    {profile.avatar ? <img src={profile.avatar} alt="" /> : initials || <UserRound size={18} />}
  </span>;
}

export function ProfileLink() {
  const t = useT();
  const { profile } = useLocalRecords();
  return <Link to="/settings/account" className="op-icon op-profile-link" aria-label={t('Local profile')} title={profile.name || t('Local profile')}>
    <Avatar profile={profile} />
  </Link>;
}

export function ProfileSettings() {
  const t = useT();
  const { profile, profileIssue, saveProfile } = useLocalRecords();
  const [draft, setDraft] = useState<Profile>();
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const upload = useRef(0);
  const value = draft ?? profile;
  return <>
    <p>{t('This profile is stored in this browser. Your display name and handle are local.')}</p>
    <form onSubmit={event => {
      event.preventDefault();
      const cleaned = { ...value, name: value.name.trim(), handle: value.handle.trim() };
      if (!validProfile(cleaned)) { setNotice('Use letters, numbers, dots, underscores or hyphens for your handle.'); return; }
      if (saveProfile(cleaned)) {
        setDraft(undefined);
        setNotice('Local profile saved.');
      } else setNotice('Local profile could not be saved.');
    }}>
      <label className="op-setting-row" id="setting-displayName" tabIndex={-1}><span>{t('Display name')}</span><input maxLength={60} value={value.name}
        onChange={event => setDraft({ ...value, name: event.target.value })} /></label>
      <label className="op-setting-row" id="setting-handle" tabIndex={-1}><span>{t('Local handle')}</span><input maxLength={32} value={value.handle}
        onChange={event => setDraft({ ...value, handle: event.target.value })} /></label>
      <div className="op-setting-row" id="setting-avatar" tabIndex={-1}>
        <label htmlFor="profile-avatar">{t('Avatar image')}</label>
        <div className="op-avatar-controls">
          <Avatar profile={value} />
          <input id="profile-avatar" type="file" accept={avatarTypes.join(',')} onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (!file) return;
            const id = ++upload.current;
            setLoading(true);
            setNotice('');
            void resizeAvatar(file).then(avatar => {
              if (upload.current === id) setDraft(previous => ({ ...(previous ?? value), avatar }));
            }).catch(() => {
              if (upload.current === id) setNotice('Choose a PNG, JPEG or WebP image up to 2 MB.');
            }).finally(() => { if (upload.current === id) setLoading(false); });
          }} />
          {value.avatar && <button type="button" onClick={() => setDraft({ ...value, avatar: '' })}>{t('Remove avatar')}</button>}
        </div>
      </div>
      <div className="op-actions">
        <button type="submit" disabled={!draft || loading}>{t('Save profile')}</button>
        <button type="button" onClick={() => {
          if (!window.confirm(t('Reset the local profile in this browser?'))) return;
          upload.current++;
          setLoading(false);
          if (saveProfile(emptyProfile, true)) {
            setDraft(undefined);
            setNotice('Local profile reset.');
          } else setNotice('Local profile could not be saved.');
        }}>{t('Reset profile')}</button>
        <Link to="/settings/general#setting-asset">{t('Preferred asset')}</Link>
      </div>
    </form>
    {profileIssue && <p role="status">{t('Local profile could not be read. Reset it to recover.')}</p>}
    {notice && <p role="status">{t(notice)}</p>}
    <p>{t('Online accounts are unavailable')}</p>
    <div className="op-actions">
      <Link to="/login">{t('Sign-in preview')}</Link>
      <Link to="/register">{t('Registration preview')}</Link>
    </div>
    <h3>{t('Planned account capabilities')}</h3>
    <div className="op-setting-row" id="setting-security" tabIndex={-1}>
      <div><label>{t('Security and login')}</label><p>{t('Managed sign-in, session security and MFA are planned.')}</p></div>
      <div><Link to="/login">{t('Planned')}</Link></div>
    </div>
    <div className="op-setting-row" id="setting-billing" tabIndex={-1}>
      <div><label>{t('Billing')}</label><p>{t('Subscriptions and credits are deferred.')}</p></div>
      <div><Link to="/roadmap">{t('Planned')}</Link></div>
    </div>
    <div className="op-setting-row" id="setting-usage" tabIndex={-1}>
      <div><label>{t('Usage')}</label><p>{t('Account usage tracking is deferred.')}</p></div>
      <div><Link to="/roadmap">{t('Planned')}</Link></div>
    </div>
  </>;
}

function download(name: string, value: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function LocalDataSettings() {
  const t = useT();
  const { preferences, issue, update } = usePreferences();
  const { notify } = useLocalRecords();
  const [pending, setPending] = useState<ReturnType<typeof parsePreferenceFile>>();
  const [notice, setNotice] = useState('');
  const job = useRef(0);
  const usage = storageOverview();
  return <>
    <h3 id="setting-storage" tabIndex={-1}>{t('Browser storage')}</h3>
    <p>{usage ? t('{keys} OptionPilot storage keys · about {bytes} bytes of key and value text.', usage) : t('Browser storage is unavailable.')}</p>
    <p>{t('Preference files include app, appearance and notification settings. Profile, notification history, saved layouts and calculator plans stay in this browser.')}</p>
    <div className="op-actions">
      <button id="setting-export" type="button" onClick={() => download('optionpilot-preferences.json', preferences)}>{t('Export preferences')}</button>
      <button id="setting-export-theme" type="button" onClick={() => download('optionpilot-theme.json', { version: 1, appearance: preferences.appearance })}>{t('Export theme')}</button>
      <label id="setting-import" tabIndex={-1}>{t('Import preferences or theme')} <input type="file" accept=".json,application/json" onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;
        const id = ++job.current;
        setNotice('');
        setPending(undefined);
        if (file.size > maxPreferenceBytes) { setNotice('The preference file is too large.'); return; }
        void file.text().then(raw => {
          if (id !== job.current) return;
          const candidate = parsePreferenceFile(raw);
          if (candidate) setPending(candidate);
          else setNotice('The preference file is invalid or uses an unsupported version.');
        }).catch(() => { if (id === job.current) setNotice('The preference file could not be read.'); });
      }} /></label>
    </div>
    <button id="setting-reset" className="op-settings-reset" type="button" disabled={issue === 'newer' || issue === 'oversized'} onClick={() => {
      if (!window.confirm(t('Reset General, Appearance and notification preferences to defaults?'))) return;
      if (update(() => structuredClone(defaultPreferences), issue === 'invalid')) {
        setNotice('Preferences reset to defaults.');
        if (defaultPreferences.notifications.application) notify('preference-reset');
      }
    }}>{t('Reset preferences')}</button>
    {notice && <p role="status">{t(notice)}</p>}
    {pending && <Modal title="Review preference import" close={() => setPending(undefined)}>
      <p>{t(pending.kind === 'theme' ? 'This file replaces Appearance settings.' : 'This file replaces General, Appearance and notification preferences.')}</p>
      <dl className="op-observation">
        {pending.kind === 'preferences' && <>
          <div><dt>{t('App language')}</dt><dd>{pending.value.general.language}</dd></div>
          <div><dt>{t('Workspace data')}</dt><dd>{t(pending.value.general.dataMode === 'demo' ? 'Demonstration' : 'Empty')}</dd></div>
        </>}
        <div><dt>{t('Theme preset')}</dt><dd>{pending.kind === 'theme' ? pending.value.preset : pending.value.appearance.preset}</dd></div>
      </dl>
      <button type="button" onClick={() => {
        if (update(previous => pending.kind === 'theme' ? { ...previous, appearance: pending.value } : pending.value, issue === 'invalid')) {
          setPending(undefined);
          setNotice('Preferences imported.');
          notify('preference-import');
        } else setNotice('Preferences could not be saved in this browser.');
      }}>{t('Apply import')}</button>
      <button type="button" onClick={() => setPending(undefined)}>{t('Cancel')}</button>
    </Modal>}
  </>;
}
