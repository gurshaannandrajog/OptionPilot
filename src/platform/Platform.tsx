import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowDownRight, ArrowRight, Bitcoin, Box, ChartNoAxesCombined, Clock, House, Landmark, Layers, Menu, Search, Settings as SettingsIcon } from 'lucide-react';
import Calculator from '../App';
import { assets, assetPath, categories, categoryPath, resolveAsset, utilities } from './registry';
import { readPreference } from './preferences';
import type { DataMode, Theme } from './preferences';
import { Modal } from './Modal';
import { AssetWorkspace } from './AssetWorkspace';
import { PreferencesProvider, usePreferences } from './PreferencesProvider';
import { Settings } from './Settings';
import { themeStyle } from './theme';
import { useT } from './i18n';
import { LocalRecordsProvider } from './LocalRecordsProvider';
import { LocalDataSettings, NotificationCenter, NotificationLink, NotificationSettings, ProfileLink, ProfileSettings } from './LocalSettings';
import { academyLinks, Academy, AccountPreview, InformationPage, ProductFooter, productLinks } from './ProductPages';

const categoryIcons = { landmark: Landmark, chart: ChartNoAxesCombined, bitcoin: Bitcoin, box: Box, layers: Layers, clock: Clock };
const groups = ['Workspace', 'Market intelligence', 'Strategies', 'Research', 'Utilities', 'Account'];
const appLinks = [
  { path: '/', title: 'Home' },
  ...categories.map(category => ({ path: categoryPath(category.id), title: category.title })),
  ...assets.flatMap(asset => asset.pages.map(page => ({
    path: assetPath(asset, page), title: page.title,
    terms: asset.symbols.join(' '),
  }))),
  ...utilities,
  ...productLinks,
  ...academyLinks,
];

export function SectionHeader({ title }: { title: string }) {
  const t = useT();
  return <header className="op-section-title"><h1>{t(title)}</h1></header>;
}

function Homescreen() {
  const t = useT();
  return <><SectionHeader title="Markets" /><div className="op-home">
    <h2>{t("Choose a market")}</h2>
    <div className="op-category-grid">{categories.map(category => {
      const Icon = categoryIcons[category.icon];
      const count = assets.filter(asset => asset.category === category.id).length;
      return <Link className="op-category-card" to={categoryPath(category.id)} key={category.id}>
        <Icon size={24} /><h3>{t(category.title)}</h3>
        <span>{count ? t(count === 1 ? '{count} asset' : '{count} assets', { count }) : t('No assets available')}</span><ArrowDownRight size={18} />
      </Link>;
    })}</div>
  </div></>;
}

function CategoryPage() {
  const t = useT();
  const { categoryId } = useParams();
  const category = categories.find(candidate => candidate.id === categoryId);
  if (!category) return <Unavailable title={t("Page unavailable")} />;
  const available = assets.filter(asset => asset.category === category.id);
  return <><SectionHeader title={category.title} /><div className="op-home">
    <Link className="op-back" to="/">{t("All markets")}</Link>
    {available.length ? <div className="op-category-grid">{available.map(asset =>
      <Link className="op-category-card" to={assetPath(asset)} key={asset.id}>
        <Bitcoin /><h3>{t(asset.title)}</h3><span>{asset.symbols[1]}</span><ArrowRight size={18} />
      </Link>)}</div> : <div className="op-placeholder">{t("No assets are available in this category.")}</div>}
  </div></>;
}

function Unavailable({ title, children }: { title: string; children?: string }) {
  const t = useT();
  return <><SectionHeader title={title} /><div className="op-home"><div className="op-placeholder">
    {children ?? t('Check the address or return to the market categories.')}
    {!children && <p><Link to="/">{t("Go to markets")}</Link></p>}
  </div></div></>;
}

function SearchApp({ close }: { close: () => void }) {
  const t = useT();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const matches = appLinks.filter(link => [link.title, t(link.title), 'terms' in link ? link.terms : '']
    .some(term => term.toLowerCase().includes(query.trim().toLowerCase())));
  return <Modal title="Search OptionPilot" close={close}><form onSubmit={event => {
    event.preventDefault();
    if (matches[0]) { navigate(matches[0].path); close(); }
  }}>
    <label className="op-search"><Search size={17} /><input data-autofocus value={query} onChange={event => setQuery(event.target.value)} aria-label={t("Search pages and assets")} placeholder={t("Search pages and assets…")} /></label>
    <ul className="op-results">{matches.map(link => <li key={link.path}>
      <Link to={link.path} onClick={close}><span>{t(link.title)}</span><ArrowRight size={15} /></Link>
    </li>)}</ul>
    {!matches.length && <p role="status">{t("No matching pages or assets.")}</p>}
  </form></Modal>;
}

export function Platform() {
  return <PreferencesProvider><LocalRecordsProvider><PlatformShell /></LocalRecordsProvider></PreferencesProvider>;
}

function PlatformShell() {
  const { preferences: { appearance, general }, mode: activeMode, reducedMotion, locale } = usePreferences();
  const theme = appearance.mode;
  const mode = general.dataMode;
  const [collapsed, setCollapsed] = useState(() => readPreference('optionpilot.platform.sidebar.v1', ['open', 'closed'] as const, 'open') === 'closed');
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const [sidebarError, setSidebarError] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const settingsOpen = /^\/settings(?:\/|$)/.test(location.pathname) || location.pathname === '/profile';
  const t = useT();
  const main = useRef<HTMLElement>(null);
  const lastApp = useRef<typeof location>(undefined);
  const boot = useRef(false);
  const initialPage = useRef(location.pathname);
  const appLocation = settingsOpen ? lastApp.current : location;
  const pathname = appLocation?.pathname.replace(/\/$/, '') || '/';
  const [prefix, currentId] = pathname.split('/').slice(1);
  const currentAsset = prefix === 'assets' ? assets.find(asset => asset.id === currentId)
    : assets.find(asset => asset.pages.some(page => page.path && '/' + page.path === pathname));
  const legacyPage = currentAsset?.pages.find(page => '/' + page.path === pathname);
  const activePath = currentAsset && legacyPage ? assetPath(currentAsset, legacyPage) : pathname;
  const validApp = currentAsset ? appLinks.some(link => link.path === activePath) : appLinks.some(link => link.path === pathname) || pathname === '/calculator';

  useEffect(() => {
    if (boot.current) return;
    boot.current = true;
    if (location.pathname !== '/' || location.search || location.hash) return;
    const preferred = assets.find(asset => asset.id === general.asset);
    if (general.startup === 'calculator') navigate('/calculators', { replace: true });
    if (general.startup === 'preferred' && preferred) navigate(assetPath(preferred), { replace: true });
  }, [general.asset, general.startup, location, navigate]);

  useEffect(() => {
    if (!appLocation) return;
    if (!settingsOpen && validApp) lastApp.current = appLocation;
    if (appLocation.pathname === initialPage.current) return;
    initialPage.current = appLocation.pathname;
    main.current?.scrollTo?.(0, 0);
    main.current?.focus();
  }, [appLocation, settingsOpen, validApp]);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!settingsOpen && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearch(true);
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, [settingsOpen]);

  function store(key: string, value: string) {
    try { localStorage.setItem(key, value); }
    catch { setSidebarError(true); }
  }

  const navigation = <>
    <NavLink end to="/" onClick={() => setDrawer(false)}><House size={16} /> {t("Markets home")}</NavLink>
    {currentAsset && <Link className="op-nav-asset" to={categoryPath(currentAsset.category)} onClick={() => setDrawer(false)}><Bitcoin size={17} />{t(currentAsset.title)} <small>{currentAsset.symbols[0]}</small></Link>}
    {groups.map(group => {
      const links = [...(currentAsset?.pages.map(page => ({ path: assetPath(currentAsset, page), title: page.navigation ?? page.title, group: page.group })) ?? []), ...utilities]
        .filter(link => link.group === group);
      return links.length > 0 && <div key={group} className="op-nav-group"><h2>{t(group)}</h2>
        {links.map(link => <Link key={link.path} to={link.path} aria-current={link.path === activePath ? 'page' : undefined}
          onClick={() => setDrawer(false)}>{t(link.title)}</Link>)}
      </div>;
    })}
  </>;

  const returnTo = lastApp.current ? lastApp.current.pathname + lastApp.current.search + lastApp.current.hash : '/';
  return <div className={'op-shell' + (collapsed ? ' op-sidebar-closed' : '') + (settingsOpen ? ' op-settings-open' : '')}
    lang={locale} data-op-theme={theme} data-density={appearance.density} data-full-width={appearance.fullWidth}
    data-reduced-motion={reducedMotion} style={themeStyle(appearance, activeMode)}>
    <aside className="op-sidebar" id="platform-sidebar">
      <Link className="op-brand" to="/">OptionPilot</Link>
      <nav aria-label={t("Main navigation")}>{navigation}</nav>
    </aside>
    <div className="op-main">
      <header className="op-topbar">
        <button className="op-desktop-menu" aria-label={t(collapsed ? 'Expand sidebar' : 'Collapse sidebar')} aria-controls="platform-sidebar" aria-expanded={!collapsed} onClick={() => {
          setCollapsed(!collapsed); store('optionpilot.platform.sidebar.v1', collapsed ? 'open' : 'closed');
        }}><Menu size={19} /></button>
        <button className="op-mobile-menu" aria-label={t("Open navigation")} aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={19} /></button>
        <Link to="/" className="op-crumb">{t("Markets")}</Link>
        {currentAsset && <><span aria-hidden="true">/</span><Link className="op-crumb" to={assetPath(currentAsset)}>{t(currentAsset.title)}</Link></>}
        <button className="op-global-search" aria-label={t("Search OptionPilot")} onClick={() => setSearch(true)}><Search size={16} /><span>{t("Search OptionPilot")}</span><kbd>Ctrl K</kbd></button>
        <NotificationLink />
        <Link to="/settings" className="op-icon" aria-label={t("Settings")}><SettingsIcon size={17} /></Link>
        <ProfileLink />
        {sidebarError && <span className="op-visually-hidden" role="status">{t('Sidebar preference could not be saved.')}</span>}
      </header>
      <main className="op-workspace" ref={main} tabIndex={-1} hidden={settingsOpen}>
        {appLocation && <Routes location={appLocation}>
          <Route path="/" element={<Homescreen />} />
          <Route path="/category/:categoryId" element={<CategoryPage />} />
          <Route path="/assets/:assetId/*" element={<AssetRoute theme={theme} mode={mode} />} />
          {assets[0].pages.filter(page => page.path).map(page =>
            <Route key={page.id} path={'/' + page.path} element={<AssetRoute legacyPath={page.path} theme={theme} mode={mode} />} />)}
          {['/calculators', '/calculator'].map(path => <Route key={path} path={path} element={<><SectionHeader title="Calculators" /><Calculator embeddedTheme={theme} /></>} />)}
          <Route path="/alerts" element={<><SectionHeader title="Notifications" /><NotificationCenter /></>} />
          <Route path="/data-health" element={<Unavailable title={t("Data Health")}>{t("Live feed monitoring is planned.")}</Unavailable>} />
          <Route path="/about" element={<InformationPage page="about" />} />
          <Route path="/roadmap" element={<InformationPage page="roadmap" />} />
          <Route path="/methodology" element={<InformationPage page="methodology" />} />
          <Route path="/academy/:topic?" element={<Academy />} />
          <Route path="/login" element={<AccountPreview />} />
          <Route path="/register" element={<AccountPreview registration />} />
          <Route path="*" element={<Unavailable title={t("Page unavailable")} />} />
        </Routes>}
        {appLocation && <ProductFooter variant={currentAsset || ['/calculator', '/calculators', '/alerts', '/data-health'].includes(pathname) ? 'compact' : 'full'} />}
      </main>
    </div>
    {settingsOpen && (location.pathname === '/profile' ? <Navigate to="/settings/account" replace /> :
      <main className="op-settings-view"><Settings returnTo={returnTo} panels={{
        notifications: <NotificationSettings />, account: <ProfileSettings />, data: <LocalDataSettings />,
      }} /><ProductFooter variant="minimal" /></main>)}
    {drawer && <Modal title="Navigation" className="op-nav-dialog" close={() => setDrawer(false)}><nav aria-label={t("Mobile navigation")}>{navigation}</nav></Modal>}
    {search && <SearchApp close={() => setSearch(false)} />}
  </div>;
}

function AssetRoute({ legacyPath, mode, theme }: { legacyPath?: string; mode: DataMode; theme: Theme }) {
  const t = useT();
  const params = useParams();
  const workspace = resolveAsset(legacyPath ? assets[0].id : params.assetId, legacyPath ?? params['*']);
  if (!workspace) return <Unavailable title={t("Asset page unavailable")} />;
  return <AssetWorkspace key={workspace.asset.id + ':' + workspace.page.id} asset={workspace.asset} page={workspace.page} mode={mode} theme={theme} />;
}
