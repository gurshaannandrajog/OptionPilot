import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChartCandlestick, ChevronDown, ChevronUp, Ellipsis, Layers, Maximize2, X } from 'lucide-react';
import { Catalogue } from '../Catalogue';
import { Modal } from '../Modal';
import { ActionButton, TimeframeControl } from '../GridControls';
import { Templates } from '../Templates';
import { chartTypes, colors, indicatorGraphId, indicatorIds, makeIndicator, overlayIds, scales, timeframes } from '../chartConfig';
import type { ChartChange, ChartChangeIntent, ChartConfig, Indicator, IndicatorId, IndicatorParameters, Overlay } from '../chartConfig';
import { validChart } from '../configuration';
import { presentationFeed } from '../presentationFeed';
import type { DisplayStudy } from '../presentationFeed';
import { indicatorFields } from '../studySettings';
import { definitions } from '../../analysis/indicators/definitions';
import { makeDisplayTime } from '../displayTime';
import { usePreferences } from '../PreferencesProvider';
import type { Metric } from '../registry';
import type { DataMode } from '../preferences';
import type { ChartSync } from './chartSync';
import type { Timeframe } from '../workspaceState';
import { ChartCanvas } from './ChartCanvas';
import { useLocalRecords } from '../LocalRecordsProvider';
import { topicForMetric } from '../ProductPages';
import { Link } from 'react-router';
import { controlLabel, useT } from '../i18n';

const heights = ['compact', 'normal', 'large'] as const;

const reasons: Record<NonNullable<DisplayStudy['reason']>, string> = {
  'invalid-parameters': 'Invalid calculation parameters.',
  'insufficient-history': 'Insufficient eligible history for these parameters.',
  'unsupported-interval': 'Unavailable for this timeframe.',
  'ineligible-input': 'Price history is ineligible.',
  'permission-denied': 'Data use is unavailable for this purpose.',
  'truncated-input': 'Calculation history is truncated.',
  'missing-input': 'A required observation is missing.',
  'zero-denominator': 'Calculation is undefined for a zero denominator.',
  'incomplete-anchor': 'Coverage from the anchor is incomplete.',
  'nonfinite': 'Calculation exceeds supported numeric precision.',
  'incompatible-chart': 'This study requires Bitcoin price candles.',
  'fixture-unavailable': 'This display fixture is unavailable for the selected period.',
  'empty-mode': 'Empty data mode.',
  'warm-up': 'Calculation is warming up.',
  gap: 'The source history has a gap.',
};

function StudyInspection({ data, timeframe }: { data: DisplayStudy; timeframe: ChartConfig['timeframe'] }) {
  const t = useT();
  const { preferences: { general } } = usePreferences();
  const dates = useMemo(() => makeDisplayTime(general), [general.region, general.timezone]);
  const result = data.result;
  const input = result?.input;
  const latest = data.channels[0]?.values.at(-1);
  return <>
    {data.reason && data.reason !== 'empty-mode' && <small>{t(reasons[data.reason])}</small>}
    {data.kind === 'display-fixture' && <small>{t("Fictional display fixture.")}</small>}
    {result?.request && input && <small>
      {t(definitions[result.request.id].method)} · {timeframe} · {t('Synthetic input')}
      {' · ' + (result.unit?.kind === 'ratio' ? t('Oscillator points (0–100)') : result.unit?.kind === 'quantity' ? 'BTC' : 'USD/BTC')}
      {input.seedStartMs !== null && ' · ' + t('Seed') + ' ' + dates.full(input.seedStartMs)}
      {input.anchor === 'UTC day' && ' · ' + t('Anchor 00:00 UTC')}
      {typeof input.anchor === 'number' && ' · ' + t('Source anchor') + ' ' + dates.full(input.anchor)}
      {latest && ' · ' + t('Observation') + ' ' + dates.full(latest.timeMs)}
      {' · ' + t('{count} eligible bars', { count: input.coverage.eligibleCount })}
      {data.channels.some(channel => channel.values.some(point => point.value === null)) && ' · ' + t('Gaps or warm-up in view')}
    </small>}
  </>;
}

export default function FinancialChart({ metric, config, defaults, apply, compact = false, mode, scope, sync, syncRange, syncCrosshair, appearance, addGraph,
  instanceScope, periodOverride, changePeriod, itemSettings }: {
  metric: Metric; config: ChartConfig; defaults: ChartConfig; apply: (change: ChartChange, intent?: ChartChangeIntent) => boolean;
  compact?: boolean; mode: DataMode; scope: string; sync: ChartSync; syncRange: boolean; syncCrosshair: boolean; appearance: string;
  addGraph?: (id: string) => boolean;
  instanceScope: string; periodOverride?: Timeframe | null; changePeriod?: (period: Timeframe | null) => void; itemSettings?: () => void;
}) {
  const t = useT();
  const { preferences: { general } } = usePreferences();
  const dates = useMemo(() => makeDisplayTime(general), [general.region, general.timezone]);
  const origin = useId();
  const { notify } = useLocalRecords();
  const fitAction = useRef<() => void>(undefined);
  const [expanded, setExpanded] = useState(false);
  const expandButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const [panel, setPanel] = useState<'indicators' | 'settings'>();
  const [templateHost, setTemplateHost] = useState<HTMLDivElement | null>(null);
  const [notice, setNotice] = useState('');
  const study = metric.study && (config.study ?? makeIndicator(metric.study));
  const readStudy = (id: IndicatorId, settings: IndicatorParameters) =>
    presentationFeed.indicator(mode, config.timeframe, id, settings, metric.id === 'price' || !!study);
  const standalone = metric.study && study ? readStudy(metric.study, study) : null;
  const reading = presentationFeed.read(mode, metric.id, config.timeframe);
  const unavailable = standalone ? standalone.reason !== null : !reading.samples.some(sample => sample.value !== null);
  const scalar = !!study || metric.id === 'volume';
  const displayedType = scalar && config.type === 'candlestick' ? 'line' : config.type;
  const configured = config.indicators.filter(item => item.visible);
  const visible = configured.filter(item => !readStudy(item.id, item).reason);
  function openSettings() {
    if (mode === 'demo' && (unavailable || configured.length > visible.length)) notify('chart-data-unavailable');
    setNotice('');
    setPanel('settings');
  }

  useLayoutEffect(() => {
    if (expanded || !returnFocus.current) return;
    returnFocus.current = false;
    const frame = requestAnimationFrame(() => expandButton.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [expanded]);

  function closeExpansion() {
    returnFocus.current = true;
    setExpanded(false);
  }

  function configureIndicator(id: IndicatorId, patch: Partial<Indicator>) {
    apply(current => ({ ...current, indicators: current.indicators.map(item => item.id === id ? { ...item, ...patch } : item) }));
  }

  function configureOverlay(id: Overlay['id'], patch: Partial<Overlay>) {
    apply(current => ({ ...current, overlays: current.overlays.map(item => item.id === id ? { ...item, ...patch } : item) }));
  }

  function parameterControls(id: IndicatorId, settings: IndicatorParameters, change: (patch: Partial<IndicatorParameters>) => void,
    context: string) {
    return indicatorFields(id, settings).map(field => <label key={field.key}>{t(field.label)}<input type="number"
      aria-label={t(context) + ' ' + t(field.key === 'period' ? 'Period' : field.label)}
      min={field.minimum} max={500} value={field.value} onChange={event => {
        const value = event.target.valueAsNumber;
        if (Number.isFinite(value) && (field.key !== 'period' || (Number.isInteger(value) && value >= 1 && value <= 500))) {
          change({ [field.key]: value });
        }
      }} /></label>);
  }

  function reorder(id: IndicatorId, direction: number) {
    apply(current => {
      const indicators = [...current.indicators];
      const from = indicators.findIndex(item => item.id === id), to = from + direction;
      if (from < 0 || !indicators[to]) return;
      [indicators[from], indicators[to]] = [indicators[to], indicators[from]];
      return { ...current, indicators };
    });
  }

  function toggleIndicator(id: IndicatorId) {
    apply(current => ({ ...current, indicators: current.indicators.some(item => item.id === id)
      ? current.indicators.map(item => item.id === id ? { ...item, visible: !item.visible } : item)
      : [...current.indicators, makeIndicator(id)] }));
  }

  function typeSelector() {
    return <label className="op-chart-type"><ChartCandlestick size={15} aria-hidden="true" /><select aria-label={controlLabel(t, metric.title + ' chart type')} value={displayedType}
          onChange={event => apply(current => ({ ...current, type: event.target.value as ChartConfig['type'] }))}>
          {chartTypes.filter(value => !scalar || value !== 'candlestick').map(value => <option key={value} value={value}>{t(value[0].toUpperCase() + value.slice(1))}</option>)}
        </select></label>;
  }

  function periodSelector() {
    return <select aria-label={controlLabel(t, metric.title + ' chart timeframe')} title={t("Chart interval")} value={config.timeframe}
          onChange={event => apply(current => ({ ...current, timeframe: event.target.value as ChartConfig['timeframe'] }), 'timeframe')}>
          {timeframes.map(value => <option key={value}>{value}</option>)}
        </select>;
  }

  function plot(small: boolean, suffix: string) {
    return <div className={'op-chart' + (small ? ' op-compact-chart' : '')}
      data-study-source={standalone?.kind ?? reading.source ?? undefined}>
      <div className="op-chart-toolbar op-actions">
        <span className="op-chart-direct-type">{typeSelector()}</span>
        <span className="op-chart-direct-period">{periodSelector()}</span>
        <span className="op-chart-direct-indicators"><ActionButton label={'Search indicators for ' + metric.title} onClick={() => { setNotice(''); setPanel('indicators'); }}><Layers size={15} /></ActionButton></span>
        <ActionButton label={'Chart settings for ' + metric.title} onClick={openSettings}><Ellipsis size={15} /></ActionButton>
        {!expanded && <ActionButton label={'Expand ' + metric.title + ' chart'} buttonRef={expandButton} onClick={() => setExpanded(true)}><Maximize2 size={15} /></ActionButton>}
      </div>
      {!small && visible.length > 0 && <div className="op-indicator-legend" aria-label={t("Visible indicator panes")}>
        {visible.map(item => <button key={item.id} title={controlLabel(t, 'Hide ' + item.id)} aria-label={controlLabel(t, 'Hide ' + item.id)}
          data-study-source={readStudy(item.id, item).kind ?? undefined}
          onClick={() => toggleIndicator(item.id)}>{item.id === 'DMI' ? 'DMI · +DI / −DI / ADX' : item.id}
          {readStudy(item.id, item).kind === 'display-fixture' && ' · ' + t('Fixture')} <X size={11} /></button>)}
      </div>}
      {!small && mode === 'demo' && configured.length > visible.length && <small>{t("Some panes are unavailable. See Chart settings.")}</small>}
      {unavailable ? <div className="op-chart-empty">{mode === 'demo' && standalone?.reason
        ? t(reasons[standalone.reason]) : t(mode === 'demo' ? 'No demo series available.' : 'No market observations available.')}</div>
        : <div className="op-chart-scroll">
          <div className="op-chart-plot" style={small ? {} : { minHeight: 145 + visible.reduce((height, item) => height + (item.height === 'compact' ? 36 : item.height === 'large' ? 78 : 51), 0) }}>
            <ChartCanvas metric={metric} config={config} mode={mode} compact={small} sync={sync} syncRange={syncRange} scope={instanceScope} fitAction={fitAction}
              syncCrosshair={syncCrosshair} origin={origin + suffix} appearance={appearance} />
          </div>
        </div>}
      <div className="op-chart-meta"><span>{t(mode === 'demo' ? 'Demo' : 'Empty')} · {dates.zone}
        {standalone?.kind === 'computed' ? ' · ' + t('Calculated') : reading.source === 'display-fixture' ? ' · ' + t('Fixture') : ''}</span>
        <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer" title="Copyright (c) 2025 TradingView, Inc.">TradingView Lightweight Charts™</a>
      </div>
    </div>;
  }

  return <>
    {expanded ? <button className="op-chart-return" onClick={closeExpansion}>{t('Return to {name} chart', { name: t(metric.title) })}</button> : plot(compact, '')}
    {expanded && <Modal title={metric.title + ' chart'} className="op-chart-dialog" close={closeExpansion} restoreFocus={false}>{plot(false, '-expanded')}</Modal>}
    {panel === 'indicators' && <Catalogue title="Indicators" close={() => setPanel(undefined)}
      description={addGraph ? 'Select an indicator to attach a pane here, or use Add graph for a separate Graphs panel.' : 'Select an indicator to attach a pane to this chart.'}
      showVerb="Attach pane for" hideVerb="Hide pane for"
      notice={notice || (compact && !expanded ? 'Attached panes appear in the expanded chart.' : undefined)}
      secondary={addGraph ? id => setNotice(addGraph(indicatorGraphId(id as IndicatorId)) ? 'Graph is available in Graphs.' : 'There is no valid space for this graph.') : undefined}
      change={id => toggleIndicator(id as IndicatorId)} entries={indicatorIds.map(id => ({
        id, title: id === 'DMI' ? 'DMI (+DI, −DI, ADX)' : id,
        secondary: addGraph ? 'Add graph' : undefined,
        state: config.indicators.find(item => item.id === id)?.visible ? 'Displayed' :
          config.indicators.some(item => item.id === id) ? 'Hidden' : 'Available',
      }))} />}
    {panel === 'settings' && <Modal title="Chart settings" close={() => setPanel(undefined)}>
      {topicForMetric(metric.id) && <Link to={'/academy/' + topicForMetric(metric.id)}>{t('Learn about this metric')}</Link>}
      <div className="op-actions">
        {typeSelector()}
        {changePeriod ? <TimeframeControl label={metric.title + ' interval preference'} value={periodOverride ?? null}
          follow change={changePeriod} /> : periodSelector()}
        <button onClick={() => { setNotice(''); setPanel('indicators'); }}>{t("Indicators")}</button>
        <button onClick={() => fitAction.current?.()} disabled={unavailable}>{t("Fit chart")}</button>
        {itemSettings && !expanded && <button onClick={() => { setPanel(undefined); itemSettings(); }}>{t("Position and item actions")}</button>}
      </div>
      <div ref={setTemplateHost} />
      <fieldset className="op-chart-options">
        <legend>{t("Display")}</legend>
        <label>{t("Scale")}<select value={config.scale} onChange={event => apply(current => ({ ...current, scale: event.target.value as ChartConfig['scale'] }))}>
          {scales.map(scale => <option key={scale} value={scale}>{t(scale)}</option>)}
        </select></label>
        <label><input type="checkbox" checked={config.grid} onChange={event => apply(current => ({ ...current, grid: event.target.checked }))} /> {t("Grid lines")}</label>
        <label><input type="checkbox" checked={config.crosshair} onChange={event => apply(current => ({ ...current, crosshair: event.target.checked }))} /> {t("Crosshair")}</label>
      </fieldset>
      {study && metric.study && <fieldset className="op-chart-options">
        <legend>{t('{name} series', { name: t(metric.title) })}</legend>
        {parameterControls(metric.study, study, patch => apply(current =>
          ({ ...current, study: { ...(current.study ?? study), ...patch } })), 'Graph')}
        <label>{t("Colour")}<select aria-label={t("Graph colour")} value={study.color} onChange={event =>
          apply(current => ({ ...current, study: { ...(current.study ?? study), color: event.target.value as Indicator['color'] } }))}>
          {colors.map(value => <option key={value} value={value}>{t(value)}</option>)}
        </select></label>
        {standalone && <StudyInspection data={standalone} timeframe={config.timeframe} />}
      </fieldset>}
      {scalar && config.type === 'candlestick' && <small>{t("Candlesticks require OHLC values. This graph uses a scalar series.")}</small>}
      <fieldset className="op-chart-options">
        <legend>{t("Indicator panes")}</legend>
        {config.indicators.length === 0 && <p>{t("Use the Indicators catalogue to add a pane.")}</p>}
        {config.indicators.map((item, index) => <div key={item.id} className="op-indicator-settings">
          <strong>{t(item.id)}</strong>
          {parameterControls(item.id, item, patch => configureIndicator(item.id, patch), item.id)}
          <label>{t("Colour")}<select aria-label={controlLabel(t, item.id + ' colour')} value={item.color}
            onChange={event => configureIndicator(item.id, { color: event.target.value as Indicator['color'] })}>
            {colors.map(value => <option key={value} value={value}>{t(value)}</option>)}
          </select></label>
          <label>{t("Height")}<select aria-label={controlLabel(t, item.id + ' pane height')} value={item.height}
            onChange={event => configureIndicator(item.id, { height: event.target.value as Indicator['height'] })}>
            {heights.map(value => <option key={value} value={value}>{t({ compact: 'Compact', normal: 'Normal', large: 'Large' }[value])}</option>)}
          </select></label>
          <div className="op-actions">
            <label><input type="checkbox" checked={item.visible} onChange={() => toggleIndicator(item.id)} /> {t("Visible")}</label>
            <ActionButton label={'Move ' + item.id + ' up'} disabled={index === 0} onClick={() => reorder(item.id, -1)}><ChevronUp size={15} /></ActionButton>
            <ActionButton label={'Move ' + item.id + ' down'} disabled={index === config.indicators.length - 1} onClick={() => reorder(item.id, 1)}><ChevronDown size={15} /></ActionButton>
            <ActionButton label={'Remove ' + item.id} onClick={() => apply(current => ({ ...current, indicators: current.indicators.filter(indicator => indicator.id !== item.id) }))}><X size={14} /></ActionButton>
          </div>
          <StudyInspection data={readStudy(item.id, item)} timeframe={config.timeframe} />
        </div>)}
      </fieldset>
      <fieldset className="op-chart-options">
        <legend>{t("Price overlays")}</legend>
        {metric.id !== 'price' && <p>{t("Overlay fixtures are available for the Bitcoin price series.")}</p>}
        {overlayIds.map(id => {
          const overlay = config.overlays.find(item => item.id === id);
          return <div key={id} className="op-indicator-settings">
            <label><input type="checkbox" checked={overlay?.visible ?? false} disabled={metric.id !== 'price'}
              onChange={() => apply(current => ({ ...current, overlays: current.overlays.some(item => item.id === id)
                ? current.overlays.map(item => item.id === id ? { ...item, visible: !item.visible } : item)
                : [...current.overlays, { id, visible: true, color: colors[overlayIds.indexOf(id) + 1] }] }))} /> {t(id)}</label>
            {overlay && <label>{t("Colour")}<select value={overlay.color} aria-label={controlLabel(t, id + ' overlay colour')}
              onChange={event => apply(current => ({ ...current, overlays: current.overlays.map(item => item.id === id
                ? { ...item, color: event.target.value as Indicator['color'] } : item) }))}>
              {colors.map(value => <option key={value} value={value}>{t(value)}</option>)}
            </select></label>}
            {overlay && id !== 'VWAP' && <label>{t("Period")}<input type="number" aria-label={controlLabel(t, id + ' overlay period')}
              min={2} max={500} value={overlay.period ?? 20} onChange={event => {
                const period = event.target.valueAsNumber;
                if (Number.isFinite(period)) configureOverlay(id, { period });
              }} /></label>}
            {overlay && id === 'Bollinger Bands' && <label>{t("Multiplier")}<input type="number" aria-label={t("Bollinger Bands multiplier")}
              min={0.1} max={10} step={0.1} value={overlay.multiplier ?? 2} onChange={event => {
                const multiplier = event.target.valueAsNumber;
                if (Number.isFinite(multiplier)) configureOverlay(id, { multiplier });
              }} /></label>}
            {overlay && metric.id === 'price' && <StudyInspection data={presentationFeed.overlay(mode, config.timeframe, overlay)}
              timeframe={config.timeframe} />}
          </div>;
        })}
      </fieldset>
      <fieldset className="op-chart-options">
        <legend>{t("Critical levels")}</legend>
        <ul className="op-levels">{config.levels.map((level, index) => <li key={index}>
          <span>{level.label || t('Level')} · {level.price}</span>
          <ActionButton label={'Remove ' + (level.label || String(level.price))} onClick={() =>
            apply(current => ({ ...current, levels: current.levels.filter(item => item !== level) }))}><X size={14} /></ActionButton>
        </li>)}</ul>
        <form className="op-level-form" onSubmit={event => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const price = Number(form.get('price'));
          const label = String(form.get('label') ?? '').trim();
          if (!Number.isFinite(price) || !apply(current => current.levels.length < 20
            ? { ...current, levels: [...current.levels, { price, label }] } : undefined)) {
            setNotice('Enter a valid level. Up to 20 levels are supported.');
            return;
          }
          setNotice('Level added.');
          event.currentTarget.reset();
        }}>
          <label>{t("Level value")}<input name="price" required type="number" step="any" /></label>
          <label>{t("Label")}<input name="label" maxLength={60} /></label>
          <button>{t("Add level")}</button>
        </form>
        {notice && <small role="status">{t(notice)}</small>}
      </fieldset>
    </Modal>}
    <Templates kind="chart" page={scope} scope={instanceScope} snapshot={() => config} valid={validChart}
      load={value => apply(() => value, 'load')}
      reset={() => apply(() => defaults, 'reset')}
      toolbarTarget={templateHost} />
  </>;
}
