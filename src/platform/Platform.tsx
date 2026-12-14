import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowDownRight, ArrowRight, Bell, Bitcoin, Box, ChartNoAxesCombined, Clock, House, Landmark, Layers, Menu, Search, Settings, User } from 'lucide-react';
import Calculator from '../App';
import { assets, assetPath, categories, categoryPath, resolveAsset, utilities } from './registry';
import { readPreference, readTheme, themes } from './preferences';
import type { DataMode, Theme } from './preferences';
import { Modal } from './Modal';
import { AssetWorkspace } from './AssetWorkspace';

const categoryIcons = { landmark: Landmark, chart: ChartNoAxesCombined, bitcoin: Bitcoin, box: Box, layers: Layers, clock: Clock };
const groups = ['Workspace', 'Market intelligence', 'Strategies', 'Research', 'Utilities', 'Account'];
const appLinks = [
  { path: '/', title: 'Home' },
  ...categories.map(category => ({ path: categoryPath(category.id), title: category.title })),
  ...assets.flatMap(asset => asset.pages.map(page => ({
    path: assetPath(asset, page), title: page.id === 'overview' ? asset.title + ' · ' + asset.symbols[0] : asset.title + ' · ' + page.title,
    terms: asset.symbols.join(' '),
  }))),
  ...utilities,
];

export function SectionHeader({ title }: { title: string }) {
  return <header className="op-section-title"><h1>{title}</h1></header>;
}

function Homescreen() {
  return <><SectionHeader title="Markets" /><div className="op-home">
    <h2>Choose a market</h2>
    <div className="op-category-grid">{categories.map(category => {
      const Icon = categoryIcons[category.icon];
      const count = assets.filter(asset => asset.category === category.id).length;
      return <Link className="op-category-card" to={categoryPath(category.id)} key={category.id}>
        <Icon size={24} /><h3>{category.title}</h3>
        <span>{count ? count + (count === 1 ? ' asset' : ' assets') : 'No assets available'}</span><ArrowDownRight size={18} />
      </Link>;
    })}</div>
  </div></>;
}

function CategoryPage() {
  const { categoryId } = useParams();
  const category = categories.find(candidate => candidate.id === categoryId);
  if (!category) return <Unavailable title="Page unavailable" />;
  const available = assets.filter(asset => asset.category === category.id);
  return <><SectionHeader title={category.title} /><div className="op-home">
    <Link className="op-back" to="/">All markets</Link>
    {available.length ? <div className="op-category-grid">{available.map(asset =>
      <Link className="op-category-card" to={assetPath(asset)} key={asset.id}>
        <Bitcoin /><h3>{asset.title}</h3><span>{asset.symbols[1]}</span><ArrowRight size={18} />
      </Link>)}</div> : <div className="op-placeholder">No assets are available in this category.</div>}
  </div></>;
}

function Unavailable({ title, children }: { title: string; children?: string }) {
  return <><SectionHeader title={title} /><div className="op-home"><div className="op-placeholder">
    {children ?? 'Check the address or return to the market categories.'}
    {!children && <p><Link to="/">Go to markets</Link></p>}
  </div></div></>;
}

function SearchApp({ close }: { close: () => void }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const matches = appLinks.filter(link => (link.title + ('terms' in link ? ' ' + link.terms : '')).toLowerCase().includes(query.trim().toLowerCase()));
  return <Modal title="Search OptionPilot" close={close}><form onSubmit={event => {
    event.preventDefault();
    if (matches[0]) { navigate(matches[0].path); close(); }
  }}>
    <label className="op-search"><Search size={17} /><input data-autofocus value={query} onChange={event => setQuery(event.target.value)} aria-label="Search pages and assets" placeholder="Search pages and assets…" /></label>
    <ul className="op-results">{matches.map(link => <li key={link.path}>
      <Link to={link.path} onClick={close}><span>{link.title}</span><ArrowRight size={15} /></Link>
    </li>)}</ul>
    {!matches.length && <p role="status">No matching pages or assets.</p>}
  </form></Modal>;
}

function SettingsPage({ theme, mode, setTheme, setMode, storageError }: {
  theme: Theme; mode: DataMode; setTheme: (theme: Theme) => void; setMode: (mode: DataMode) => void; storageError: boolean;
}) {
  return <><SectionHeader title="Settings" /><div className="op-home">
    <div className="op-placeholder op-settings">
      <label>Appearance<select value={theme} onChange={event => setTheme(event.target.value as Theme)}>
        {themes.map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
      </select></label>
      <label>Workspace data<select value={mode} onChange={event => setMode(event.target.value as DataMode)}>
        <option value="demo">Demonstration</option><option value="empty">Empty</option>
      </select></label>
      <p>Language · English</p><p>Observation times · IST</p>
      {storageError && <p role="status">Preferences could not be saved in this browser.</p>}
    </div>
  </div></>;
}

export function Platform() {
  const [theme, setTheme] = useState(readTheme);
  const [mode, setMode] = useState(() => readPreference('optionpilot.platform.data-mode.v1', ['demo', 'empty'] as const, 'demo'));
  const [collapsed, setCollapsed] = useState(() => readPreference('optionpilot.platform.sidebar.v1', ['open', 'closed'] as const, 'open') === 'closed');
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const location = useLocation();
  const main = useRef<HTMLElement>(null);
  const initialPage = useRef(location.pathname);
  const pathname = location.pathname.replace(/\/$/, '') || '/';
  const [prefix, currentId] = pathname.split('/').slice(1);
  const currentAsset = prefix === 'assets' ? assets.find(asset => asset.id === currentId)
    : assets.find(asset => asset.pages.some(page => page.path && '/' + page.path === pathname));
  const legacyPage = currentAsset?.pages.find(page => '/' + page.path === pathname);
  const activePath = currentAsset && legacyPage ? assetPath(currentAsset, legacyPage) : pathname;

  useEffect(() => {
    if (location.pathname === initialPage.current) return;
    initialPage.current = location.pathname;
    main.current?.scrollTo?.(0, 0);
    main.current?.focus();
  }, [location.pathname]);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearch(true);
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);

  function store(key: string, value: string) {
    try { localStorage.setItem(key, value); }
    catch { setStorageError(true); }
  }

  const navigation = <>
    <NavLink end to="/" onClick={() => setDrawer(false)}><House size={16} /> Markets home</NavLink>
    {currentAsset && <Link className="op-nav-asset" to={categoryPath(currentAsset.category)} onClick={() => setDrawer(false)}><Bitcoin size={17} />{currentAsset.title} <small>{currentAsset.symbols[0]}</small></Link>}
    {groups.map(group => {
      const links = [...(currentAsset?.pages.map(page => ({ path: assetPath(currentAsset, page), title: page.navigation ?? page.title, group: page.group })) ?? []), ...utilities]
        .filter(link => link.group === group);
      return links.length > 0 && <div key={group} className="op-nav-group"><h2>{group}</h2>
        {links.map(link => <Link key={link.path} to={link.path} aria-current={link.path === activePath ? 'page' : undefined}
          onClick={() => setDrawer(false)}>{link.title}</Link>)}
      </div>;
    })}
  </>;

  return <div className={'op-shell' + (collapsed ? ' op-sidebar-closed' : '')} data-op-theme={theme}>
    <aside className="op-sidebar" id="platform-sidebar">
      <Link className="op-brand" to="/">OptionPilot</Link>
      <nav aria-label="Main navigation">{navigation}</nav>
    </aside>
    <div className="op-main">
      <header className="op-topbar">
        <button className="op-desktop-menu" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-controls="platform-sidebar" aria-expanded={!collapsed} onClick={() => {
          setCollapsed(!collapsed); store('optionpilot.platform.sidebar.v1', collapsed ? 'open' : 'closed');
        }}><Menu size={19} /></button>
        <button className="op-mobile-menu" aria-label="Open navigation" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={19} /></button>
        <Link to="/" className="op-crumb">Markets</Link>
        {currentAsset && <><span aria-hidden="true">/</span><Link className="op-crumb" to={assetPath(currentAsset)}>{currentAsset.title}</Link></>}
        <button className="op-global-search" aria-label="Search OptionPilot" onClick={() => setSearch(true)}><Search size={16} /><span>Search OptionPilot</span><kbd>Ctrl K</kbd></button>
        <Link to="/alerts" className="op-icon" aria-label="Alerts"><Bell size={17} /></Link>
        <Link to="/settings" className="op-icon" aria-label="Settings"><Settings size={17} /></Link>
        <Link to="/profile" className="op-icon" aria-label="Profile"><User size={17} /></Link>
      </header>
      <main className="op-workspace" ref={main} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Homescreen />} />
          <Route path="/category/:categoryId" element={<CategoryPage />} />
          <Route path="/assets/:assetId/*" element={<AssetRoute theme={theme} mode={mode} />} />
          {assets[0].pages.filter(page => page.path).map(page =>
            <Route key={page.id} path={'/' + page.path} element={<AssetRoute legacyPath={page.path} theme={theme} mode={mode} />} />)}
          {['/calculators', '/calculator'].map(path => <Route key={path} path={path} element={<><SectionHeader title="Calculators" /><Calculator embeddedTheme={theme} /></>} />)}
          <Route path="/alerts" element={<Unavailable title="Alerts">Alert rules and delivery are planned.</Unavailable>} />
          <Route path="/data-health" element={<Unavailable title="Data Health">Live feed monitoring is planned.</Unavailable>} />
          <Route path="/profile" element={<Unavailable title="Profile">Account sign-in is planned. Preferences are stored in this browser.</Unavailable>} />
          <Route path="/settings" element={<SettingsPage theme={theme} mode={mode} storageError={storageError} setTheme={next => {
            setTheme(next); store('optionpilot.theme', next);
          }} setMode={next => { setMode(next); store('optionpilot.platform.data-mode.v1', next); }} />} />
          <Route path="*" element={<Unavailable title="Page unavailable" />} />
        </Routes>
      </main>
    </div>
    {drawer && <Modal title="Navigation" className="op-nav-dialog" close={() => setDrawer(false)}><nav aria-label="Mobile navigation">{navigation}</nav></Modal>}
    {search && <SearchApp close={() => setSearch(false)} />}
  </div>;
}

function AssetRoute({ legacyPath, mode, theme }: { legacyPath?: string; mode: DataMode; theme: Theme }) {
  const params = useParams();
  const workspace = resolveAsset(legacyPath ? assets[0].id : params.assetId, legacyPath ?? params['*']);
  if (!workspace) return <Unavailable title="Asset page unavailable" />;
  return <AssetWorkspace key={workspace.asset.id + ':' + workspace.page.id} asset={workspace.asset} page={workspace.page} mode={mode} theme={theme} />;
}
