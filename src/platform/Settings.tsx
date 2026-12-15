import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowLeft, Bell, Database, Globe, Palette, Search, UserRound } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { themes } from './preferences';
import { usePreferences } from './PreferencesProvider';
import { displayRegions, locales, preferredAssets, startupPages, timezones } from './userPreferences';
import type { GeneralPreferences } from './userPreferences';
import { colorRoles, contrasts, defaultAppearance, densities, fontFamilies, headingFonts, motionOptions, paletteFor, themePresets, themeStyle } from './theme';
import type { Appearance, ColorMode } from './theme';
import { timeframes } from './chartConfig';
import { useT } from './i18n';
import { useLocalRecords } from './LocalRecordsProvider';
import { Avatar } from './LocalSettings';

const categories = [
  { id: 'general', label: 'General', group: 'App', icon: Globe },
  { id: 'appearance', label: 'Appearance', group: 'App', icon: Palette },
  { id: 'notifications', label: 'Notifications', group: 'App', icon: Bell },
  { id: 'account', label: 'Local profile', group: 'Account', icon: UserRound },
  { id: 'data', label: 'Local storage and data controls', group: 'Data & privacy', icon: Database },
] as const;
type Category = typeof categories[number]['id'];
const languageNames = { en: 'English', hi: 'हिन्दी', mr: 'मराठी', 'pa-IN': 'ਪੰਜਾਬੀ (ਗੁਰਮੁਖੀ)', auto: 'Browser language' };
const presetNames = { classic: 'Classic', 'royal-light': 'Royal Light', 'royal-dark': 'Royal Dark', professional: 'Professional' };
const familyNames = { inter: 'Inter', jakarta: 'Plus Jakarta Sans', editorial: 'Bodoni Moda', system: 'System' };
const modeNames = { system: 'System', light: 'Light', dark: 'Dark' };
const generalRows = {
  language: ['App language', 'Change the language of OptionPilot controls.', 'Language'],
  region: ['Regional formatting', 'Choose the locale for displayed dates and numbers.', 'Locale'],
  timezone: ['Display timezone', 'Changes the time shown on charts and observations.', 'Time zone'],
  numberStyle: ['Number grouping', 'Use lakh and crore or international grouping.', 'Number style'],
  currency: ['Preferred currency', 'Applies when a screen offers currency conversion.', 'Currency'],
  dataMode: ['Workspace data', 'Show synthetic demonstration data or an empty workspace.', 'Demo, Empty'],
  startup: ['Startup page', 'Applies when you open OptionPilot at its home address.', 'Home'],
  asset: ['Preferred asset', 'Used when the startup page is Preferred asset.', 'Market, Bitcoin'],
  timeframe: ['New chart timeframe', 'Applies to new graphs. Saved chart periods take priority.', 'Timeframe, interval'],
} as const;
const appearanceRows = {
  mode: ['Display mode', 'Follow your system or choose light or dark.', 'Theme'],
  preset: ['Theme preset', 'Choose the colors of the interface.', 'Classic, Royal, Professional'],
  heading: ['Heading font', 'Used for page titles.', 'Typeface'],
  subheading: ['Subheading font', 'Used for workspace, section and item titles.', 'Typography'],
  body: ['Body font', 'Used for controls and content.', 'Typeface'],
  scale: ['Global font scale', 'Scales interface, content and chart text together.', 'Text size, zoom'],
  ui: ['Interface font size', 'Base size for navigation and controls.', 'Text size'],
  content: ['Content font size', 'Base size for page content and headings.', 'Text size'],
  chart: ['Chart label size', 'Base size for axis and chart labels.', 'Text size'],
  density: ['Interface density', 'Changes spacing in controls and tables.', 'Compact, Comfortable'],
  contrast: ['Contrast', 'Strengthen text and separator contrast.', 'Readability'],
  motion: ['Reduce motion', 'Control layout animations and transitions.', 'Animation'],
  fullWidth: ['Full-width pages', 'Use the available width for page content.', 'Width'],
  colors: ['Custom colors', 'Customize light and dark colors independently.', 'Accent, background, card, chart'],
} as const;
type Row = readonly [label: string, description: string, aliases?: string];
const notificationRows = {
  'notification-application': ['Application notices', 'Receive notices from this browser as you use OptionPilot.', 'Notifications'],
  'notification-workspace': ['Workspace and storage', 'Receive notices from this browser as you use OptionPilot.', 'Storage'],
  'notification-data-health': ['Data availability', 'Receive notices from this browser as you use OptionPilot.', 'Data'],
} as const;
const accountRows = {
  displayName: ['Display name', 'This profile is stored in this browser. Your display name and handle are local.', 'Profile'],
  handle: ['Local handle', 'This profile is stored in this browser. Your display name and handle are local.', 'Profile'],
  avatar: ['Avatar image', 'Choose a PNG, JPEG or WebP image up to 2 MB.', 'Avatar'],
  security: ['Security and login', 'Managed sign-in, session security and MFA are planned.', 'Sign in, Account'],
  billing: ['Billing', 'Subscriptions and credits are deferred.', 'Account'],
  usage: ['Usage', 'Account usage tracking is deferred.', 'Account'],
} as const;
const dataRows = {
  storage: ['Browser storage', 'Preference files include app, appearance and notification settings. Profile, notification history, saved layouts and calculator plans stay in this browser.', 'Storage'],
  export: ['Export preferences', 'Export preferences'],
  'export-theme': ['Export theme', 'Export theme'],
  import: ['Import preferences or theme', 'Import preferences or theme', 'Import'],
  reset: ['Reset preferences', 'Reset General, Appearance and notification preferences to defaults?', 'Reset'],
} as const;
const searchRows: { category: Category; id: string; row: Row }[] = [
  ...Object.entries(generalRows).map(([id, row]) => ({ category: 'general' as const, id, row })),
  ...Object.entries(appearanceRows).map(([id, row]) => ({ category: 'appearance' as const, id, row })),
  ...Object.entries(notificationRows).map(([id, row]) => ({ category: 'notifications' as const, id, row })),
  ...Object.entries(accountRows).map(([id, row]) => ({ category: 'account' as const, id, row })),
  ...Object.entries(dataRows).map(([id, row]) => ({ category: 'data' as const, id, row })),
];

function SettingsRow({ id, row, children }: { id: string; row: Row; children: ReactNode }) {
  const t = useT();
  return <div className="op-setting-row" id={'setting-' + id} tabIndex={-1}>
    <div><label htmlFor={'control-' + id}>{t(row[0])}</label><p id={'description-' + id}>{t(row[1])}</p></div>
    <div>{children}</div>
  </div>;
}

function Choice<T extends string>({ id, row, value, options, change, label }: {
  id: string; row: Row; value: T; options: readonly T[]; change: (value: T) => void; label?: (value: T) => string;
}) {
  return <SettingsRow id={id} row={row}>
    <select id={'control-' + id} aria-describedby={'description-' + id} value={value} onChange={event => change(event.target.value as T)}>
      {options.map(option => <option value={option} key={option}>{label ? label(option) : option}</option>)}
    </select>
  </SettingsRow>;
}

function General() {
  const t = useT();
  const { preferences: { general }, update } = usePreferences();
  const change = <K extends keyof GeneralPreferences>(key: K) => (value: GeneralPreferences[K]) =>
    update(previous => ({ ...previous, general: { ...previous.general, [key]: value } }));
  return <>
    <Choice id="language" row={generalRows.language} value={general.language} options={[...locales, 'auto']} change={change('language')}
      label={value => value === 'auto' ? t(languageNames.auto) : languageNames[value]} />
    <Choice id="region" row={generalRows.region} value={general.region} options={displayRegions} change={change('region')} />
    <Choice id="timezone" row={generalRows.timezone} value={general.timezone} options={timezones} change={change('timezone')}
      label={value => value === 'system' ? t('System') : value === 'Asia/Kolkata' ? 'IST (Asia/Kolkata)' : value} />
    <Choice id="numberStyle" row={generalRows.numberStyle} value={general.numberStyle} options={['indian', 'international']}
      change={change('numberStyle')} label={value => t(value === 'indian' ? 'Indian' : 'International')} />
    <Choice id="currency" row={generalRows.currency} value={general.currency} options={['USD', 'INR']} change={change('currency')} />
    <Choice id="dataMode" row={generalRows.dataMode} value={general.dataMode} options={['demo', 'empty']} change={change('dataMode')}
      label={value => t(value === 'demo' ? 'Demonstration' : 'Empty')} />
    <Choice id="startup" row={generalRows.startup} value={general.startup} options={startupPages} change={change('startup')}
      label={value => t({ markets: 'Markets', preferred: 'Preferred asset', calculator: 'Calculators' }[value])} />
    <Choice id="asset" row={generalRows.asset} value={general.asset} options={preferredAssets} change={change('asset')}
      label={value => t(value ? 'Bitcoin' : 'None')} />
    <Choice id="timeframe" row={generalRows.timeframe} value={general.timeframe} options={['workspace', ...timeframes]} change={change('timeframe')}
      label={value => value === 'workspace' ? t('Workspace default') : value} />
  </>;
}

const colorNames = { accent: 'Accent', canvas: 'Page background', foreground: 'Foreground', card: 'Cards', sidebar: 'Sidebar', topbar: 'Top bar', chart: 'Chart surface' };

function AppearanceSettings() {
  const t = useT();
  const { preferences: { appearance }, update, mode } = usePreferences();
  const [previewMode, setPreviewMode] = useState<ColorMode>();
  const editing = previewMode ?? mode;
  const palette = paletteFor(appearance, editing);
  const change = <K extends keyof Appearance>(key: K) => (value: Appearance[K]) =>
    update(previous => ({ ...previous, appearance: { ...previous.appearance, [key]: value } }));
  function scale(id: 'scale' | 'ui' | 'content' | 'chart', min: number, max: number, step = 1) {
    return <SettingsRow id={id} row={appearanceRows[id]}>
      <div className="op-range">
        <input id={'control-' + id} type="range" min={min} max={max} step={step} value={appearance[id]}
          onChange={event => change(id)(event.target.valueAsNumber)} />
        <output htmlFor={'control-' + id}>{appearance[id]}{id === 'scale' ? '%' : ' px'}</output>
      </div>
    </SettingsRow>;
  }
  return <>
    <Choice id="mode" row={appearanceRows.mode} value={appearance.mode} options={themes} change={change('mode')} label={value => t(modeNames[value])} />
    <Choice id="preset" row={appearanceRows.preset} value={appearance.preset} options={themePresets} label={value => t(presetNames[value])}
      change={value => update(previous => ({ ...previous, appearance: {
        ...previous.appearance, preset: value,
        mode: value === 'royal-light' ? 'light' : value === 'royal-dark' ? 'dark' : previous.appearance.mode,
      } }))} />
    <Choice id="heading" row={appearanceRows.heading} value={appearance.heading} options={headingFonts} change={change('heading')}
      label={value => value === 'preset' ? t('Preset font') : t(familyNames[value])} />
    <Choice id="subheading" row={appearanceRows.subheading} value={appearance.subheading} options={fontFamilies} change={change('subheading')} label={value => t(familyNames[value])} />
    <Choice id="body" row={appearanceRows.body} value={appearance.body} options={['inter', 'jakarta', 'system']} change={change('body')} label={value => t(familyNames[value])} />
    {scale('scale', 85, 125, 5)}{scale('ui', 12, 20)}{scale('content', 12, 22)}{scale('chart', 10, 18)}
    <Choice id="density" row={appearanceRows.density} value={appearance.density} options={densities} change={change('density')}
      label={value => t({ compact: 'Compact', standard: 'Standard', comfortable: 'Comfortable' }[value])} />
    <Choice id="contrast" row={appearanceRows.contrast} value={appearance.contrast} options={contrasts} change={change('contrast')}
      label={value => t(value === 'high' ? 'High' : 'Standard')} />
    <Choice id="motion" row={appearanceRows.motion} value={appearance.motion} options={motionOptions} change={change('motion')}
      label={value => t({ system: 'System', on: 'On', off: 'Off' }[value])} />
    <SettingsRow id="fullWidth" row={appearanceRows.fullWidth}>
      <input type="checkbox" id="control-fullWidth" checked={appearance.fullWidth} onChange={event => change('fullWidth')(event.target.checked)} />
    </SettingsRow>
    <fieldset className="op-color-editor" id="setting-colors" tabIndex={-1}>
      <legend>{t(appearanceRows.colors[0])}</legend>
      <label>{t('Color mode')} <select value={editing} onChange={event => setPreviewMode(event.target.value as ColorMode)}>
        <option value="light">{t('Light')}</option><option value="dark">{t('Dark')}</option>
      </select></label>
      <div className="op-color-grid">
        {colorRoles.map(role => <label key={role}>{t(colorNames[role])}<input type="color" value={palette[role]}
          onChange={event => {
            const color = event.target.value;
            update(previous => ({ ...previous, appearance: { ...previous.appearance, colors: {
              ...previous.appearance.colors, [editing]: { ...previous.appearance.colors[editing], [role]: color },
            } } }));
          }} /></label>)}
      </div>
      <div className="op-theme-preview" data-op-theme={editing} style={themeStyle(appearance, editing)}>
        <h3>{t('Theme preview')}</h3><p>{t('Bitcoin price')} <b>50,250 USD</b> <span className="op-positive">+1.2%</span></p>
      </div>
      <button type="button" onClick={() => update(previous => ({ ...previous, appearance: {
        ...previous.appearance, colors: { ...previous.appearance.colors, [editing]: {} },
      } }))}>{t('Reset colors for this mode')}</button>
    </fieldset>
    <button className="op-settings-reset" type="button" onClick={() => update(previous => ({
      ...previous, appearance: structuredClone(defaultAppearance),
    }))}>{t('Reset appearance')}</button>
  </>;
}

const issues = {
  invalid: 'Preferences could not be read. Safe defaults are active.',
  newer: 'These preferences were saved by a newer version. Use that version to edit them.',
  oversized: 'Stored preferences exceed the supported size and were preserved. Safe defaults are active.',
  storage: 'Browser storage is unavailable. Safe defaults are active.',
};

export function Settings({ returnTo, panels }: {
  returnTo: string;
  panels?: Partial<Record<Category, ReactNode>>;
}) {
  const t = useT();
  const { failed, issue, blockedWrite } = usePreferences();
  const { profile } = useLocalRecords();
  const { pathname, hash, key } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const section = categories.find(category => '/settings/' + category.id === pathname.replace(/\/$/, '')) ?? categories[0];
  const term = query.trim().toLocaleLowerCase();
  const matches = term ? searchRows.filter(({ category, row }) =>
    [...row, categories.find(item => item.id === category)?.label].filter((value): value is string => !!value)
      .some(value => [value, t(value)].some(text => text.toLocaleLowerCase().includes(term)))) : [];
  const matchingCategories = term ? categories.filter(category =>
    [category.label, category.group].some(value => [value, t(value)].some(text => text.toLocaleLowerCase().includes(term)))) : [];

  useEffect(() => {
    if (hash.startsWith('#setting-')) {
      const target = document.getElementById(hash.slice(1));
      if (target) { target.focus(); target.scrollIntoView?.({ block: 'nearest' }); return; }
    }
    heading.current?.focus();
  }, [pathname, hash, key]);

  function open(id: Category, anchor?: string) {
    setQuery('');
    navigate('/settings/' + id + (anchor ? '#setting-' + anchor : ''));
  }

  return <div className="op-settings-shell">
    <aside className="op-settings-nav">
      <Link to={returnTo} className="op-settings-back"><ArrowLeft size={17} />{t('Back to app')}</Link>
      <Link to="/settings/account" className="op-settings-profile">
        <Avatar profile={profile} /><span>{profile.name || t('Local profile')}{profile.handle && <small>@{profile.handle}</small>}</span>
      </Link>
      <form role="search" className="op-settings-search" onSubmit={event => {
        event.preventDefault();
        if (matches[0]) open(matches[0].category, matches[0].id);
        else if (matchingCategories[0]) open(matchingCategories[0].id);
      }}>
        <Search size={17} aria-hidden="true" />
        <input ref={search} type="search" value={query} placeholder={t('Search settings')} aria-label={t('Search settings')}
          onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') setQuery(''); }} />
      </form>
      <nav aria-label={t('Settings navigation')}>
        {['Account', 'App', 'Data & privacy'].map(group => <div key={group}>
          <h2>{t(group)}</h2>
          {categories.filter(category => category.group === group).map(({ icon: Icon, id, label }) =>
            <NavLink to={'/settings/' + id} aria-current={section.id === id ? 'page' : undefined} key={id} onClick={() => setQuery('')}>
              <Icon size={17} aria-hidden="true" />{t(label)}
            </NavLink>)}
        </div>)}
      </nav>
    </aside>
    <div className="op-settings-content">
      <header><h1 ref={heading} tabIndex={-1}>{t('Settings')}</h1></header>
      {issue && <p className="op-settings-notice" role="status">
        {t(issues[issue])}
        {issue === 'invalid' && <> <Link to="/settings/data">{t('Recover in Local storage and data controls')}</Link></>}
      </p>}
      {blockedWrite && !failed && <p className="op-settings-notice" role="status">
        {t(issue === 'newer'
          ? 'Edits cannot be saved while a newer-version preference record is preserved.'
          : issue === 'oversized'
            ? 'Edits cannot be saved while an oversized preference record is preserved.'
            : 'Edits cannot be saved while a damaged preference record is preserved.')}
        {issue === 'invalid' && <> <Link to="/settings/data">{t('Recover in Local storage and data controls')}</Link></>}
      </p>}
      {failed && <p className="op-settings-notice" role="status">{t('Preferences could not be saved in this browser.')}</p>}
      {term ? <section aria-label={t('Search results')}>
        <h2>{t('Search results')}</h2>
        <ul className="op-results">
          {matchingCategories.map(category => <li key={category.id}><button type="button" onClick={() => open(category.id)}>{t(category.label)}</button></li>)}
          {matches.map(({ category, id, row }) => <li key={id}><button type="button" onClick={() => open(category, id)}>{t(row[0])}</button></li>)}
        </ul>
        {!matches.length && !matchingCategories.length && <p role="status">{t('No matching settings.')}</p>}
      </section> : <section aria-label={t(section.label)}>
        <h2>{t(section.label)}</h2>
        {section.id === 'general' ? <General /> : section.id === 'appearance' ? <AppearanceSettings /> : panels?.[section.id]}
      </section>}
    </div>
  </div>;
}
