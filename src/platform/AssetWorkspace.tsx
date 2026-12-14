import { lazy, memo, Suspense, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Calculator from '../App';
import { Workspace } from './Workspace';
import type { UpdateResult, WorkspaceRenderer } from './Workspace';
import { Templates } from './Templates';
import { defaultChart, timeframes } from './chartConfig';
import { defaultDashboard, validChart, validDashboard } from './configuration';
import { displayDate } from './demo';
import { presentationFeed } from './presentationFeed';
import { browserStorage, clearNamedChildren, listTemplates, readLast, writeLast } from './templateStorage';
import type { Template } from './templateStorage';
import { dashboardKey, migrateDashboard, readDashboard, replacePrimary, snapshotState, validDashboardState, workspaceIds, writeDashboard } from './workspaceState';
import type { DashboardState } from './workspaceState';
import type { Asset, Metric, WorkspacePage } from './registry';
import type { DataMode, Theme } from './preferences';
import type { ChartChange, ChartChangeIntent, ChartConfig } from './chartConfig';
import type { ChartSync } from './charts/chartSync';
import type { Timeframe } from './workspaceState';

const FinancialChart = lazy(() => import('./charts/FinancialChart'));
const decimal = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const compactNumber = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 2 });
const tiny = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 5 });
const fullNumber = new Intl.NumberFormat('en-IN', { maximumSignificantDigits: 15 });

function observeTheme(change: () => void) {
  const preference = window.matchMedia?.('(prefers-color-scheme: dark)');
  preference?.addEventListener('change', change);
  return () => preference?.removeEventListener('change', change);
}

function observation(metric: Metric, timeframe: string, mode: DataMode) {
  const interval = timeframes.find(value => value === timeframe) ?? '1h';
  const feed = presentationFeed.read(mode, metric.id, interval);
  const demo = feed.samples;
  const point = demo.at(-1);
  const previous = demo.at(-2);
  const example = feed.example;
  const current = point?.value ?? null;
  const prior = previous?.value ?? null;
  const change = current !== null && prior !== null && prior !== 0 ? (current - prior) / Math.abs(prior) : null;
  const unit = metric.unit ?? '';
  const full = current !== null ? fullNumber.format(current) : example?.value ?? 'Unavailable';
  const value = current !== null ? (Math.abs(current) < 0.1 ? tiny : Math.abs(current) < 10000 ? decimal : compactNumber).format(current)
    : example?.value ?? 'Unavailable';
  return { demo, interval, example, value, full, unit, change, feed, status: current !== null || example ? 'Demo' : 'Unavailable' };
}

function Sparkline({ data, rising }: { data: number[]; rising: boolean }) {
  const min = Math.min(...data);
  const span = Math.max(Math.max(...data) - min, Number.EPSILON);
  const points = data.map((value, i) => (i * 72 / Math.max(1, data.length - 1)) + ',' + (19 - (value - min) / span * 16));
  return <svg className={'op-sparkline ' + (rising ? 'op-positive' : 'op-negative')} viewBox="0 0 72 22" aria-hidden="true">
    <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>;
}

function reading(value: ReturnType<typeof observation>) {
  return <>{value.value}{value.demo.length > 0 && <small> {value.unit}</small>}</>;
}

function MetricCard({ metric, timeframe, mode }: { metric: Metric; timeframe: string; mode: DataMode }) {
  const value = observation(metric, timeframe, mode);
  return <div className="op-metric-reading">
    <div className="op-reading-value"><strong title={value.full + (value.unit ? ' ' + value.unit : '')}
      aria-label={value.full + (value.unit ? ' ' + value.unit : '')}>{reading(value)}</strong>
      {value.demo.length > 0 && value.demo.slice(-25).every(point => point.value !== null)
        && <Sparkline data={value.demo.slice(-25).map(point => point.value!)} rising={(value.change ?? 0) >= 0} />}
    </div>
    <div className="op-reading-meta">
      {value.change !== null && <span className={value.change >= 0 ? 'op-positive' : 'op-negative'}>
        {value.change >= 0 ? '+' : '−'}{decimal.format(Math.abs(value.change * 100))}% <span>{value.interval}</span>
      </span>}
      <small>{value.status === 'Unavailable' && metric.unit ? metric.unit + ' · ' : ''}{value.status}</small>
    </div>
  </div>;
}

function MetricDetails({ metric, timeframe, mode }: { metric: Metric; timeframe: string; mode: DataMode }) {
  const value = observation(metric, timeframe, mode);
  const [detailOpen, setDetailOpen] = useState(false);
  return <>
    <dl className="op-observation">
      <div><dt>Value</dt><dd>{value.full}{value.demo.length > 0 && value.unit && ' ' + value.unit}</dd></div>
      <div><dt>Change</dt><dd>{value.change === null ? 'Unavailable' : (value.change >= 0 ? '+' : '−') + decimal.format(Math.abs(value.change * 100)) + '%'}</dd></div>
      <div><dt>Comparison</dt><dd>{value.change === null ? 'Unavailable' : value.interval}</dd></div>
      <div><dt>Observation time</dt><dd>{value.feed.timeMs === null ? 'Unavailable' : displayDate(value.feed.timeMs) + ' IST'}</dd></div>
      <div><dt>Source</dt><dd>{value.feed.source === 'normalized-synthetic' ? 'Coherent synthetic candle history'
        : value.feed.source === 'display-fixture' ? 'Local synthetic display fixture' : 'Unavailable'}</dd></div>
      {value.feed.result && <>
        <div><dt>Coverage</dt><dd>{value.feed.result.coverage.eligibleCount} eligible bars · {value.interval}</dd></div>
        <div><dt>Method</dt><dd>{metric.id === 'volume' ? 'Candle base volume' : value.feed.result.source?.series.method === 'independent-native-history'
          ? 'Independent native history' : 'Coherent minute history'}</dd></div>
        <div><dt>Available at</dt><dd>{value.feed.availableAtMs === null ? 'Unknown' : displayDate(value.feed.availableAtMs) + ' IST'}</dd></div>
      </>}
      <div><dt>Status</dt><dd>{value.status}</dd></div>
    </dl>
    {value.example && <>
      <button aria-expanded={detailOpen} onClick={() => setDetailOpen(!detailOpen)}>{detailOpen ? 'Hide' : 'Read'} demo detail</button>
      {detailOpen && <p>{value.example.description}</p>}
    </>}
    {!value.example && <p>{value.status === 'Demo' ? 'Synthetic series for ' + metric.title + '.'
      : 'An observation for ' + metric.title + ' is unavailable.'}</p>}
  </>;
}

function DetailChart({ metric, defaults, mode, scope, instance, sync, appearance }: {
  metric: Metric; defaults: ChartConfig; mode: DataMode; scope: string; instance: string; sync: ChartSync; appearance: string;
}) {
  const storageScope = scope + (instance === '1b' ? ':1b' : '') + ':inspection:' + metric.id;
  const [initial] = useState(() => readLast(browserStorage, 'chart', storageScope, validChart, defaults));
  const [config, setConfig] = useState(initial.config);
  const current = useRef(config);
  const [notice, setNotice] = useState(initial.error ?? '');
  return <>
    <FinancialChart metric={metric} config={config} defaults={defaults} apply={(change, intent) => {
      const next = change(current.current);
      if (!next) return false;
      try { writeLast(browserStorage, 'chart', storageScope, next); setNotice(''); }
      catch { setNotice('Chart preferences could not be saved.'); if (intent === 'load' || intent === 'reset') return false; }
      current.current = next;
      setConfig(next);
      return true;
    }} mode={mode} scope={scope} instanceScope={scope + ':' + instance + ':inspection:' + metric.id} sync={sync} syncRange={false} syncCrosshair={false} appearance={appearance} compact />
    {notice && <p role="status">{notice}</p>}
  </>;
}

const WorkspaceChart = memo(function WorkspaceChart({ metric, timeframe, config, chartKey, setChart, compact, mode, scope, sync, syncRange, syncCrosshair, appearance, addGraph, instanceScope, periodOverride, changePeriod, settings }: {
  metric: Metric; timeframe: string; config?: ChartConfig; chartKey: string;
  setChart: (key: string, definitionId: string, change: ChartChange, intent?: ChartChangeIntent) => boolean;
  compact?: boolean; mode: DataMode; scope: string; sync: ChartSync; syncRange: boolean; syncCrosshair: boolean; appearance: string;
  addGraph?: (id: string) => boolean;
  instanceScope: string; periodOverride?: Timeframe | null; changePeriod?: (value: Timeframe | null) => void; settings?: () => void;
}) {
  const defaults = useMemo(() => defaultChart(metric.id, timeframe), [metric.id, timeframe]);
  const effective = useMemo(() => !config ? defaults : config.timeframe === defaults.timeframe ? config : { ...config, timeframe: defaults.timeframe }, [config, defaults]);
  return <FinancialChart metric={metric} config={effective} defaults={defaults} apply={(change, intent) => setChart(chartKey, metric.id, change, intent)}
    compact={compact} mode={mode} scope={scope} sync={sync} syncRange={syncRange}
    syncCrosshair={syncCrosshair} appearance={appearance} addGraph={addGraph} instanceScope={instanceScope}
    periodOverride={periodOverride} changePeriod={changePeriod} itemSettings={settings} />;
});

function legacySnapshots(asset: Asset, page: WorkspacePage, scope: string): Template<DashboardState>[] {
  const records = listTemplates(browserStorage, 'dashboard', scope, (value): value is unknown => value !== undefined, true);
  return records.templates.flatMap(template => {
    const origins = asset.pages.filter(origin => (template.directory === 'global' || template.directory === asset.id + '/' + origin.id)
      && validDashboard(template.config, asset, origin));
    if (origins.length !== 1) return [];
    const origin = origins[0];
    if (!validDashboard(template.config, asset, origin)) return [];
    const config = migrateDashboard(template.config, asset, origin);
    return validDashboardState(config, asset, page) ? [{ ...template, id: 'legacy:' + template.id, config }] : [];
  });
}

export function AssetWorkspace({ asset, page, theme, mode }: { asset: Asset; page: WorkspacePage; theme: Theme; mode: DataMode }) {
  const scope = asset.id + '/' + page.id;
  const defaults = useMemo(() => migrateDashboard(defaultDashboard(asset, page), asset, page), [asset, page]);
  const [initial] = useState(() => readDashboard(browserStorage, scope, asset, page));
  const [dashboard, setDashboard] = useState(initial.config);
  const current = useRef(dashboard);
  const [blocked, setBlocked] = useState(initial.kind === 'blocked');
  const [notice, setNotice] = useState(blocked ? 'Stored dashboard could not be read. Original data was preserved.' : '');
  const [resetRevision, bumpReset] = useState(0);
  const isDark = useSyncExternalStore(observeTheme, () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  const appearance = theme === 'system' ? isDark ? 'dark' : 'light' : theme;

  function commit(config: DashboardState, atomic = false, recover = false): UpdateResult {
    if (!validDashboardState(config, asset, page) || (atomic && blocked && !recover)) return 'rejected';
    let outcome: UpdateResult = 'session';
    if (!blocked || recover) {
      try {
        if (recover) {
          const raw = browserStorage.getItem(dashboardKey(scope));
          if (raw !== null) browserStorage.setItem(dashboardKey(scope) + ':recovery:' + crypto.randomUUID(), raw);
        }
        writeDashboard(browserStorage, scope, config);
        outcome = 'saved';
        if (recover) setBlocked(false);
      } catch {
        if (atomic) return 'rejected';
      }
    }
    current.current = config;
    setDashboard(config);
    return outcome;
  }

  function renderer(instance: string): WorkspaceRenderer {
    return (config, setChart, scope, addGraph, sync) => ({
      card: (metric, timeframe) => <MetricCard metric={metric} mode={mode} timeframe={timeframe} />,
      details: (metric, timeframe) => <MetricDetails metric={metric} mode={mode} timeframe={timeframe} />,
      chart: ({ metric, chartKey, detail, size, converted, timeframe, periodOverride, changePeriod, settings }) => {
        const interval = timeframe ?? asset.defaults.timeframe;
        const instanceScope = scope + ':' + instance + ':' + chartKey;
        return <Suspense fallback={<p role="status">Loading chart…</p>}>
          {detail ? <DetailChart key={chartKey} metric={metric} defaults={defaultChart(metric.id, interval)}
            mode={mode} scope={scope} instance={instance} sync={sync} appearance={appearance} />
            : <WorkspaceChart metric={metric} config={config.charts[chartKey]} timeframe={interval}
              chartKey={chartKey} setChart={setChart}
              compact={!!converted || size?.w === 1 || size?.h === 1} mode={mode} scope={scope} sync={sync} syncRange={config.syncRange}
              syncCrosshair={config.syncCrosshair} appearance={appearance} addGraph={addGraph} instanceScope={instanceScope}
              periodOverride={periodOverride} changePeriod={changePeriod} settings={settings} />}
        </Suspense>;
      },
    });
  }

  function changeInformation(expected: DashboardState['information'], next: DashboardState['information']) {
    return current.current.information === expected ? commit({ ...current.current, information: next, panelTitles: [...page.panels] }) : 'rejected';
  }

  function loadDashboard(value: DashboardState) {
    if (!validDashboardState(value, asset, page)) return false;
    if (commit({ ...value, panelTitles: [...page.panels] }, true) !== 'saved') return false;
    try { clearNamedChildren(scope); }
    catch { setNotice('Dashboard restored. Subordinate template associations could not be cleared.'); }
    bumpReset(revision => revision + 1);
    return true;
  }

  return <>
    <header className="op-section-title op-asset-title">
      <h1>{page.title}</h1>
      <div className="op-actions">
        <Templates kind="dashboard-v2" page={scope} scope={scope} snapshot={() => snapshotState(dashboard, asset)}
          valid={(value): value is DashboardState => validDashboardState(value, asset, page)}
          legacy={legacySnapshots(asset, page, scope)} load={loadDashboard} reset={() => loadDashboard(defaults)} />
      </div>
    </header>
    {notice && <p role="status">{notice}</p>}
    {blocked && <button onClick={() => {
      setNotice(commit(current.current, true, true) === 'saved' ? 'Recovered dashboard saved. Original data was retained.' : 'Recovery could not be saved. Original data was retained.');
    }}>Save recovered dashboard</button>}
    {workspaceIds.map(id => <Workspace key={id} id={id} resetRevision={resetRevision} asset={asset} page={page} mode={mode}
      config={dashboard.workspaces[id]} defaults={defaults.workspaces[id]} informationGrid={dashboard.information}
      onPrimary={(expected, next, atomic) => {
        const active = current.current;
        if (active.workspaces[id] !== expected) return 'rejected';
        const replacement = replacePrimary(active, id, next, asset, page);
        return replacement ? commit(replacement, atomic) : 'rejected';
      }} onInformation={changeInformation} render={renderer(id)} />)}
    <Workspace asset={asset} page={page} mode={mode} resetRevision={resetRevision} config={dashboard.workspaces['1a']} defaults={defaults.workspaces['1a']}
      informationGrid={dashboard.information} onPrimary={() => 'rejected'} onInformation={changeInformation} render={renderer('information')} />
    {page.id === 'analysis' && <ReportOutline panels={page.panels} />}
    {page.calculator && <Calculator embeddedTheme={theme} />}
  </>;
}

function ReportOutline({ panels }: { panels: string[] }) {
  const [selection, setSelection] = useState('latest');
  return <section className="op-report">
    <header className="op-section-title"><h2>Analysis report</h2>
      <select aria-label="Report period" value={selection} onChange={event => setSelection(event.target.value)}>
        <option value="latest">Latest</option><option value="historical">Historical</option>
      </select>
    </header>
    <div className="op-placeholder">
      <p>{selection === 'latest' ? 'No report has been generated.' : 'No archived reports are available.'}</p>
      <dl className="op-observation"><div><dt>Report ID</dt><dd>Unavailable</dd></div><div><dt>Generated</dt><dd>Unavailable</dd></div><div><dt>Data cutoff</dt><dd>Unavailable</dd></div></dl>
      <nav aria-label="Report sections" className="op-report-index">{panels.map((panel, index) => <a href={'#report-' + index} key={panel}
        onClick={event => { event.preventDefault(); const heading = document.getElementById('report-' + index); heading?.focus(); heading?.scrollIntoView(); }}>{panel}</a>)}</nav>
      {panels.map((panel, index) => <details key={panel}><summary id={'report-' + index}>{panel}</summary><p>Planned report section.</p></details>)}
    </div>
  </section>;
}
