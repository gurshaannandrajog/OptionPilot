import { controlLabel, useT } from './i18n';
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import { Link } from 'react-router';
import { ChartNoAxesCombined, Ellipsis, Eye, EyeOff, LayoutGrid, Lock, Maximize2, Minimize2, Minus, Plus, Search, Unlock } from 'lucide-react';
import { Catalogue } from './Catalogue';
import { Modal } from './Modal';
import { ActionButton, EntityHeader, keyboardPlacement, placement, PositionActions, ResizeHandles, TimeframeControl } from './GridControls';
import { interactiveTarget, targetCell, useGridGesture } from './gridGesture';
import { GridPreviewLayer } from './GridPreviewLayer';
import type { GridPreview, Zone } from './gridGesture';
import { applyRects, bounded, convertTile, fits as fitsTarget, fixedBounds, placeItem, positions, presentationNames, presentations, regions, sameRect, scalarPresentations, showTile, tileItems, tileMinimum, unitSize } from './grid';
import type { Grid, GridId, Rect, Region, ResizeEdge, Size, Tile } from './grid';
import { workspaceCatalogue } from './configuration';
import { addInstance, arrangeItems, changeGridBounds, entityTimeframe, explicitTimeframe, itemTimeframe, resetTimeframeOverrides, snapshotPrimary, validPrimary } from './workspaceState';
import type { PrimaryConfig, Timeframe, WorkspaceId, WorkspaceTile } from './workspaceState';
import { chooseSubdivision, focusedPlacement, innerBounds } from './workspaceGeometry';
import { defaultTable } from './tableSettings';
import type { TableSettings } from './tableSettings';
import { WorkspaceTable } from './WorkspaceTable';
import type { TableReading } from './WorkspaceTable';
import type { ChartChange, ChartChangeIntent } from './chartConfig';
import type { ChartSync } from './charts/chartSync';
import { chartSync } from './charts/chartSync';
import { Templates } from './Templates';
import { browserStorage, clearNamedChildren } from './templateStorage';
import { assetPath } from './registry';
import type { Asset, Metric, WorkspacePage } from './registry';
import type { DataMode } from './preferences';
import { defaultChart } from './chartConfig';
import { useWorkspaceSpace } from './useWorkspaceSpace';
import { usePreferences } from './PreferencesProvider';
import { topicForMetric } from './ProductPages';

const labels: Record<GridId, string> = { cards: 'Metric cards', graphs: 'Graphs', markets: 'Markets', information: 'Workspace 2' };
type Menu = { grid: GridId; id: string };
type ChartSlot = { metric: Metric; chartKey: string; detail?: boolean; size?: Size; converted?: boolean; timeframe?: Timeframe;
  periodOverride?: Timeframe | null; changePeriod?: (period: Timeframe | null) => void; settings?: () => void };
type WorkspaceRendering = {
  card: (metric: Metric, timeframe: string) => ReactNode;
  chart: (slot: ChartSlot) => ReactNode;
  details: (metric: Metric, timeframe: string) => ReactNode;
  reading: (metric: Metric, timeframe: string) => TableReading;
};
export type WorkspaceRenderer = (
  config: PrimaryConfig, setChart: (key: string, definitionId: string, change: ChartChange, intent?: ChartChangeIntent) => boolean, scope: string,
  addGraph: ((id: string) => boolean) | undefined, sync: ChartSync,
) => WorkspaceRendering;

type Operation = 'move' | 'resize';

export type UpdateResult = 'saved' | 'session' | 'rejected';
interface WorkspaceProps {
  asset: Asset;
  page: WorkspacePage;
  mode: DataMode;
  render: WorkspaceRenderer;
  id?: WorkspaceId;
  resetRevision?: number;
  config: PrimaryConfig;
  defaults: PrimaryConfig;
  informationGrid: Grid;
  onPrimary: (expected: PrimaryConfig, next: PrimaryConfig, atomic: boolean) => UpdateResult;
  onInformation: (expected: Grid, next: Grid) => UpdateResult;
}

const definition = (tile: Tile) => 'definitionId' in tile ? (tile as WorkspaceTile).definitionId : tile.id;
const placed = (tile: Tile) => tile.visible && !('overflow' in tile && tile.overflow);
function newlyOverflowed(before: readonly WorkspaceTile[], after: readonly WorkspaceTile[]) {
  const previouslyRetained = new Set(before.filter(item => item.overflow).map(item => item.id));
  return after.filter(item => item.overflow && !previouslyRetained.has(item.id)).length;
}
const overflowPreference = 'optionpilot.platform.resize-overflow-notice.v1';
let sessionSuppressed = false;

export function Workspace({ asset, page, mode, render, id: workspaceId, resetRevision = 0,
  config, defaults, informationGrid, onPrimary, onInformation }: WorkspaceProps) {
  const t = useT();
  const catalogue = useMemo(() => workspaceCatalogue(asset, page), [asset, page]);
  const { preferences: { general }, reducedMotion } = usePreferences();
  const scope = asset.id + '/' + page.id;
  const sync = useMemo(chartSync, []);
  const current = useRef(config);
  const currentInformation = useRef(informationGrid);
  const [notice, setNotice] = useState('');
  const [geometryNotice, setGeometryNotice] = useState('');
  const [overflowNotice, setOverflowNotice] = useState(0);
  const [retained, setRetained] = useState<Region>();
  const [retainedChart, setRetainedChart] = useState<{ region: Region; item: WorkspaceTile }>();
  const [catalogueId, setCatalogueId] = useState<GridId>();
  const [menu, setMenu] = useState<Menu>();
  const [detail, setDetail] = useState<{ metric: Metric; timeframe: Timeframe }>();
  const [layoutSettings, setLayoutSettings] = useState(false);
  const requestTemplateReset = useRef<() => void>(null);
  const [entitySettings, setEntitySettings] = useState<Region>();
  const [focus, setFocus] = useState<{ expanded?: Region; minimized: Region[] }>({ minimized: [] });
  const { expanded, minimized } = focus;
  const [panelFocus, setPanelFocus] = useState<{ expanded?: string; minimized: string[] }>({ minimized: [] });
  const focusTarget = useRef<string>(undefined);
  const previousReset = useRef(resetRevision);
  const geometryLocked = workspaceId ? config.locked : !!informationGrid.locked;
  const { begin, preview, cancel } = useGridGesture();
  const primary = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const meta = useRef<HTMLDivElement>(null);
  const outer = useRef<HTMLDivElement>(null);
  const cards = useRef<HTMLDivElement>(null);
  const graphs = useRef<HTMLDivElement>(null);
  const markets = useRef<HTMLDivElement>(null);
  const information = useRef<HTMLDivElement>(null);
  const refs = { outer, cards, graphs, markets, information };
  const moves = useRef<{ element: HTMLElement; previous: DOMRect }[]>([]);
  const fitted = useWorkspaceSpace(primary, header, meta);
  const shortcuts = useId();
  const defaultPeriod = defaultChart('', asset.defaults.timeframe).timeframe;

  useLayoutEffect(() => {
    current.current = config;
    currentInformation.current = informationGrid;
    for (const { element, previous } of moves.current) {
      if (!element.isConnected) continue;
      const next = element.getBoundingClientRect();
      const dx = previous.left - next.left, dy = previous.top - next.top;
      if (dx || dy) element.animate?.([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
        { duration: 145, easing: 'ease-out' });
    }
    moves.current = [];
  }, [config, informationGrid]);

  useLayoutEffect(() => {
    if (previousReset.current === resetRevision) return;
    previousReset.current = resetRevision;
    resetFocus();
  });

  useLayoutEffect(() => {
    const target = focusTarget.current;
    if (!target) return;
    focusTarget.current = undefined;
    const controls = primary.current?.querySelectorAll<HTMLElement>('[data-focus-action]');
    (Array.from(controls ?? []).find(control => control.dataset.focusAction === target) ?? header.current)?.focus();
  }, [focus]);

  function resetFocus() {
    cancel();
    setFocus({ minimized: [] });
    setPanelFocus({ minimized: [] });
    setRetained(undefined);
    setRetainedChart(undefined);
  }

  function changeFocus(region: Region, action: 'maximize' | 'minimize' | 'restore') {
    cancel();
    focusTarget.current = (action === 'restore' ? 'maximize' : 'restore') + ':' + region;
    if (action === 'maximize') setFocus({ expanded: region, minimized: minimized.filter(id => id !== region) });
    else if (action === 'minimize') setFocus({ expanded: expanded === region ? undefined : expanded, minimized: [...minimized, region] });
    else setFocus({ minimized: minimized.filter(id => id !== region) });
  }

  function changePanelFocus(id: string, action: 'maximize' | 'minimize' | 'restore') {
    cancel();
    setPanelFocus(previous => ({
      expanded: action === 'maximize' ? id : previous.expanded === id ? undefined : previous.expanded,
      minimized: action === 'minimize' ? [...new Set([...previous.minimized, id])] : previous.minimized.filter(panel => panel !== id),
    }));
    const target = action === 'minimize' || action === 'maximize' ? 'panel-restore:' : 'panel-maximize:';
    requestAnimationFrame(() => {
      const controls = information.current?.closest('.op-information')?.querySelectorAll<HTMLElement>('[data-focus-action]');
      Array.from(controls ?? []).find(control => control.dataset.focusAction === target + id)?.focus();
    });
  }

  function panelVisibility(id: string) {
    toggleItem('information', id);
  }

  function capturePositions(zone: Zone) {
    if (reducedMotion) return;
    moves.current = Array.from(refs[zone].current?.children ?? []).filter((node): node is HTMLElement =>
      node instanceof HTMLElement && !!node.dataset.windowId).map(element => ({ element, previous: element.getBoundingClientRect() }));
  }

  const gridAt = (id: GridId): Grid => id === 'information' ? informationGrid : config.grids[id];
  const boundsFor = (id: Zone, base = config) => id === 'outer' || id === 'information' ? fixedBounds
    : innerBounds(base.outer[id], base.grids[id].subdivision);
  const editableGrid = (id: GridId): Grid => id === 'information' ? currentInformation.current : current.current.grids[id];

  function outcome(result: UpdateResult, message: string, report = setNotice) {
    report(result === 'saved' ? message : result === 'session' ? 'Changes are active for this session. Stored configuration was preserved.'
      : 'The change could not be applied. The configuration was kept.');
    return result !== 'rejected';
  }

  function apply(change: (base: PrimaryConfig) => PrimaryConfig | undefined, message = '', atomic = false, report = setNotice) {
    const base = current.current;
    const next = change(base);
    if (!next) return false;
    cancel();
    const result = onPrimary(base, next, atomic);
    if (result !== 'rejected') current.current = next;
    return outcome(result, message, report);
  }

  function applyInformation(change: (base: Grid) => Grid, message = '', report = setNotice) {
    const base = currentInformation.current;
    const next = change(base);
    cancel();
    const result = onInformation(base, next);
    if (result !== 'rejected') currentInformation.current = next;
    return outcome(result, message, report);
  }

  function updateGrid(id: GridId, items: Tile[], message = '', report = setNotice) {
    if (id === 'information') {
      const accepted = applyInformation(base => ({ ...base, items }), message, report);
      if (accepted) {
        const visible = new Set(items.filter(item => item.visible).map(item => item.id));
        if ((panelFocus.expanded && !visible.has(panelFocus.expanded)) || panelFocus.minimized.some(panel => !visible.has(panel))) {
          setPanelFocus({
            expanded: panelFocus.expanded && visible.has(panelFocus.expanded) ? panelFocus.expanded : undefined,
            minimized: panelFocus.minimized.filter(panel => visible.has(panel)),
          });
        }
      }
      return accepted;
    }
    return apply(base => {
      const grid = base.grids[id];
      const next = items as WorkspaceTile[];
      const ids = new Set(next.map(item => item.id));
      const charts = { ...base.charts };
      for (const item of grid.items) {
        if (!ids.has(item.id) && item.id !== item.definitionId) delete charts[id + ':' + item.id];
      }
      const restored = arrangeItems(next, boundsFor(id, base))!;
      return { ...base, charts, grids: { ...base.grids, [id]: { ...grid, items: restored } } };
    }, message, false, report);
  }

  function graphAddition(definitionId: string, target?: Rect, instanceId?: string, base = current.current) {
    const grid = base.grids.graphs;
    const items = grid.items;
    if (!catalogue.graphs.some(entry => entry.id === definitionId)) return;
    const id = instanceId ?? (items.some(item => item.id === definitionId) ? crypto.randomUUID() : definitionId);
    const item = addInstance('graphs', items, definitionId, id);
    if (!item) return;
    const bounds = boundsFor('graphs', base);
    if (grid.presentation !== 'grid' && !target) return { items: [...items, item], id };
    const visible = items.filter(placed);
    const original = visible[0];
    if (!target && !base.locked && visible.length === 1 && original.rect.w === bounds.w && original.rect.h === bounds.h) {
      const rect = { x: 0, y: bounds.h - 1, w: bounds.w, h: 1 };
      const resized = { ...original.rect, h: bounds.h - 1 };
      return { id, items: [...items.map(tile => tile.id === original.id ? { ...tile, rect: resized, preferred: resized } : tile),
        { ...item, rect, preferred: rect, overflow: false }] };
    }
    const occupied = visible.map(tile => tile.rect);
    const free = target ? fitsTarget(target, occupied, bounds) && target : positions(1, 1, bounds).find(rect => fitsTarget(rect, occupied, bounds));
    if (free) return { id, items: [...items, { ...item, rect: free, preferred: free, overflow: false }] };
    if (base.locked || !target) return;
    const next = placeItem([...tileItems(visible), { id, rect: target }], id, target, 'resize', bounds);
    if (next) return { id, items: [...applyRects(items, next) as WorkspaceTile[], { ...item, rect: target, preferred: target, overflow: false }] };
  }

  function commitGraph(added: NonNullable<ReturnType<typeof graphAddition>>, source?: WorkspaceTile) {
    return apply(base => {
      const hidden = base.hidden.filter(region => region !== 'graphs');
      const chart = source && base.charts['graphs:' + source.id];
      const charts = chart ? { ...base.charts, ['graphs:' + added.id]: structuredClone(chart) } : base.charts;
      const timeframeOverride = source ? explicitTimeframe(base, 'graphs', source)
        : base.timeframes?.graphs || general.timeframe === 'workspace' ? null : general.timeframe;
      const items = added.items.map(item => item.id === added.id ? { ...item, timeframeOverride } : item);
      return { ...base, charts, hidden, grids: { ...base.grids, graphs: { ...base.grids.graphs, items } } };
    }, 'Graph added.');
  }

  function addChart(id: string) {
    const added = graphAddition(id);
    if (!added) { setNotice('Graphs is full or there is no safe placement.'); return false; }
    return commitGraph(added);
  }

  const content = useMemo(() => render(config, (key, definitionId, change, intent = 'settings') => apply(base => {
    const separator = key.indexOf(':');
    const region = key.slice(0, separator) as Region;
    const grid = base.grids[region];
    const item = grid?.items.find(candidate => candidate.id === key.slice(separator + 1));
    if (!item) return;
    const timeframe = itemTimeframe(base, region, item, defaultPeriod);
    const saved = base.charts[key];
    const effective = saved ? { ...saved, timeframe } : defaultChart(definitionId, timeframe);
    const changed = change(effective);
    if (!changed) return;
    const chart = intent === 'reset' ? { ...changed, timeframe } : changed;
    const timeframeOverride = intent === 'timeframe' || intent === 'load' ? chart.timeframe : explicitTimeframe(base, region, item);
    const grids = timeframeOverride !== item.timeframeOverride ? { ...base.grids, [region]: { ...grid,
      items: grid.items.map(candidate => candidate === item ? { ...item, timeframeOverride } : candidate),
    } } : base.grids;
    return { ...base, grids, charts: { ...base.charts, [key]: chart } };
  }, '', intent === 'load' || intent === 'reset'), scope, addChart, sync), [config, expanded, general.timeframe, render, scope, sync]);

  function changeItemPeriod(region: Region, id: string, value: Timeframe | null) {
    setGeometryNotice('');
    apply(base => {
      const grid = base.grids[region];
      return { ...base, grids: { ...base.grids, [region]: { ...grid, items: grid.items.map(item =>
        item.id === id ? { ...item, timeframeOverride: value } : item) } } };
    });
  }

  function sharedPeriod(region: Region) {
    return <TimeframeControl label={labels[region] + ' timeframe'} value={entityTimeframe(config, region, defaultPeriod)}
      change={value => {
        setGeometryNotice('');
        if (value) apply(base => ({ ...base, timeframes: { ...base.timeframes, [region]: value } }));
      }}
      reset={() => { setGeometryNotice(''); apply(base => resetTimeframeOverrides(base, region)); }} />;
  }

  function informationPeriod(tile: Tile, title: string) {
    if (!/flow|news|events|structure|positioning|trend|historical/i.test(title)) return;
    return <select aria-label={controlLabel(t, title + ' planned analysis period')} title={t("Period preference for planned analysis")}
      value={tile.informationPeriod ?? '1D'} onChange={event => {
        const informationPeriod = event.target.value as Tile['informationPeriod'];
        updateGrid('information', currentInformation.current.items.map(item => item.id === tile.id ? { ...item, informationPeriod } : item));
      }}><option value="1D">{t("Daily")}</option><option value="1W">{t("Weekly")}</option></select>;
  }

  function loadWorkspace(value: PrimaryConfig, message: string) {
    if (!apply(() => value, message, true)) return false;
    try { clearNamedChildren(scope + ':' + workspaceId); }
    catch { setNotice('Workspace restored. Chart template associations could not be cleared.'); }
    resetFocus();
    return true;
  }

  function toggleItem(id: GridId, key: string) {
    const items = editableGrid(id).items;
    const existing = items.find(item => item.id === key);
    if (existing?.visible) {
      updateGrid(id, items.map(item => item.id === key ? { ...item, visible: false, ...('overflow' in item ? { overflow: false } : {}) } : item), 'Item hidden.');
      return;
    }
    if (id === 'information') {
      const next = showTile(items, key);
      if (next) updateGrid(id, next, 'Item displayed.');
      else setNotice('There is no free rectangle in this grid.');
      return;
    }
    if (id === 'graphs' && !existing) { addChart(key); return; }
    const base = current.current;
    const grid = base.grids[id];
    const tile = existing ? { ...existing as WorkspaceTile, visible: true, overflow: true } : addInstance(id, grid.items, key, key);
    if (!tile) { setNotice('This item is already configured or the entity has 54 items.'); return; }
    const candidate = existing ? grid.items.map(item => item.id === tile.id ? tile : item) : [...grid.items, tile];
    const arranged = arrangeItems(candidate, boundsFor(id, base))!;
    if (grid.presentation === 'grid' && arranged.find(item => item.id === tile.id)?.overflow) {
      setNotice('There is no free rectangle in this grid. Resize, hide or remove an item first.');
      return;
    }
    updateGrid(id, arranged, 'Item displayed.');
  }

  function label(zone: Zone, id: string) {
    const tile = zone === 'outer' ? undefined : gridAt(zone).items.find(item => item.id === id);
    return zone === 'outer' ? labels[id as Region] : catalogue[zone].find(entry => entry.id === (tile ? definition(tile) : id))?.title ?? id;
  }

  function announceOverflow(count: number) {
    if (!count || sessionSuppressed) return;
    try { if (browserStorage.getItem(overflowPreference) === 'hidden') return; } catch { /* Session preference still applies. */ }
    setOverflowNotice(count);
  }

  function buildPreview(zone: Zone, id: string, requested: Rect, next?: Record<string, Rect>, before: Record<string, Rect> = {}, commit?: () => void, overflow = 0, bounds = boundsFor(zone)): GridPreview {
    return {
      zone, valid: !!next, overflow,
      layers: next ? Object.entries(next).filter(([key, rect]) => key === id || !before[key] || !sameRect(rect, before[key]))
        .map(([key, rect]) => ({ id: key, rect, active: key === id, label: label(zone, key) }))
        : bounded(requested, bounds) ? [{ id, rect: requested, active: true, label: label(zone, id) }] : [],
      commit,
    };
  }

  function isCurrentGeometry(zone: Zone, base: PrimaryConfig, info: Grid) {
    return zone === 'information' ? currentInformation.current === info && !info.locked
      : current.current === base && !base.locked;
  }

  function place(zone: Zone, id: string, rect: Rect, operation: Operation, base: PrimaryConfig, info: Grid, report = setNotice) {
    const bounds = boundsFor(zone, base);
    const propose = (next?: Record<string, Rect>, before?: Record<string, Rect>, commit?: () => void, overflow = 0) =>
      buildPreview(zone, id, rect, next, before, () => {
        if (isCurrentGeometry(zone, base, info)) commit?.();
      }, overflow, bounds);
    if (zone === 'outer') {
      const otherRegions = regions.filter(region => region !== id);
      const next = expanded
        ? focusedPlacement(rect, otherRegions.map(region => base.outer[region]), bounds) && { ...base.outer, [id]: rect }
        : placeItem(regions.map(region => ({ id: region, rect: base.outer[region] })), id, rect, operation);
      if (!next) return propose();
      const outer = { cards: next.cards, graphs: next.graphs, markets: next.markets };
      const available = refs.outer.current;
      const tracks = available ? getComputedStyle(available) : undefined;
      const horizontalGap = parseFloat(tracks?.columnGap ?? '') || 0, verticalGap = parseFloat(tracks?.rowGap ?? '') || 0;
      const unitWidth = ((available?.clientWidth || 900) - 2 * horizontalGap) / 3;
      const unitHeight = ((available?.clientHeight || 580) - 2 * verticalGap) / 3;
      const grids = { ...base.grids };
      let overflow = 0;
      for (const region of regions) {
        const previous = base.outer[region], allocation = outer[region];
        if (previous.w === allocation.w && previous.h === allocation.h) continue;
        const grid = base.grids[region];
        const inner = refs[region].current;
        const gap = inner ? getComputedStyle(inner) : undefined;
        const chrome = inner?.parentElement?.querySelector('.op-subhead')?.getBoundingClientRect().height ?? 34;
        const subdivision = expanded ? grid.subdivision : chooseSubdivision(allocation, {
          w: unitWidth * allocation.w + (allocation.w - 1) * horizontalGap - 4,
          h: unitHeight * allocation.h + (allocation.h - 1) * verticalGap - chrome - 2,
        },
        { w: parseFloat(gap?.columnGap ?? '') || 0, h: parseFloat(gap?.rowGap ?? '') || 0 }, grid.subdivision,
        grid.items.filter(item => item.visible && item.chartOnly).map(item => ({ cells: tileMinimum(item), surface: { w: 220, h: 175 } })));
        if (expanded && grid.items.some(item => placed(item) && !bounded(item.rect, innerBounds(allocation, subdivision)))) return propose();
        grids[region] = changeGridBounds(grid, previous, allocation, subdivision, operation === 'resize');
        overflow += newlyOverflowed(grid.items, grids[region].items);
      }
      if (overflow && operation !== 'resize') return propose();
      return propose(next, base.outer, () => {
        if (regions.some(region => !sameRect(base.outer[region], next[region]))) {
          capturePositions('outer');
          if (apply(latest => ({ ...latest, outer, grids }), 'Section layout updated.', false, report)) announceOverflow(overflow);
        }
      }, overflow);
    }
    const items = zone === 'information' ? info.items : base.grids[zone].items;
    const visible = tileItems(items.filter(placed));
    const before = Object.fromEntries(visible.map(item => [item.id, item.rect]));
    const focused = zone === 'information' ? panelFocus.expanded === id : expanded === zone;
    if (!focused && zone !== 'information' && operation === 'resize') {
      const currentItems = base.grids[zone].items;
      let arranged = arrangeItems(currentItems, bounds, { id, rect }, 'compact');
      if (!arranged) return propose();
      if (newlyOverflowed(currentItems, arranged)) {
        // Give already placed neighbours a bounded opportunity to compact before retaining them.
        const packed = placeItem(visible, id, rect, 'resize', bounds);
        if (packed) {
          const compacted = currentItems.map(item => packed[item.id]
            ? { ...item, rect: packed[item.id], preferred: item.id === id ? rect : item.preferred } : item);
          arranged = arrangeItems(compacted, bounds, { id, rect }, 'compact')!;
        }
      }
      const overflow = newlyOverflowed(currentItems, arranged);
      const next = Object.fromEntries(arranged.filter(placed).map(item => [item.id, item.rect]));
      return propose(next, before, () => {
        if (overflow || Object.entries(next).some(([key, value]) => !before[key] || !sameRect(before[key], value))) {
          capturePositions(zone);
          if (updateGrid(zone, arranged, 'Item size updated.', report)) announceOverflow(overflow);
        }
      }, overflow);
    }
    const item = items.find(tile => tile.id === id);
    const next = focused
      ? item && focusedPlacement(rect, visible.filter(tile => tile.id !== id).map(tile => tile.rect), bounds, tileMinimum(item))
        ? { ...before, [id]: rect } : undefined
      : placeItem(visible, id, rect, operation, bounds);
    return propose(next, before, () => {
      if (!next || !Object.entries(next).some(([key, value]) => !sameRect(before[key], value))) return;
      capturePositions(zone);
      const updated = items.map(tile => {
        const rect = next[tile.id];
        if (!placed(tile) || !rect || sameRect(rect, tile.rect)) return tile;
        return 'preferred' in tile ? { ...tile, rect, preferred: rect } : { ...tile, rect };
      });
      updateGrid(zone, updated, 'Item layout updated.', report);
    });
  }

  function reorder(zone: GridId, id: string, target: string, base: PrimaryConfig, info: Grid): GridPreview {
    const items = [...(zone === 'information' ? info.items : base.grids[zone].items)];
    const from = items.findIndex(item => item.id === id), to = items.findIndex(item => item.id === target);
    if (from < 0 || to < 0 || from === to) return { zone, valid: from === to && from >= 0, layers: [] };
    const [item] = items.splice(from, 1);
    items.splice(to, 0, item);
    return { zone, valid: true, layers: [], commit: () => {
      if (!isCurrentGeometry(zone, base, info)) return;
      capturePositions(zone);
      updateGrid(zone, items, 'Item order updated.');
    } };
  }

  function reject(report = setNotice) { report('That arrangement does not fit. The layout was restored.'); }

  function keyboardOrMenu(zone: Zone, id: string, shown: Rect, requested: Rect, operation: Operation, report = setNotice) {
    const base = current.current, info = currentInformation.current;
    report('');
    if (!isCurrentGeometry(zone, base, info)) return;
    const rect = zone === 'outer' ? base.outer[id as Region] : editableGrid(zone).items.find(item => item.id === id && placed(item))?.rect;
    if (!rect) return;
    const adjusted = {
      x: rect.x + (requested.x - shown.x), y: rect.y + (requested.y - shown.y),
      w: rect.w + (requested.w - shown.w), h: rect.h + (requested.h - shown.h),
    };
    const next = place(zone, id, adjusted, operation, base, info, report);
    if (next.valid) next.commit?.();
    else reject(report);
  }

  function linkPreview(definitionId: string, instanceId: string, target: Rect, base: PrimaryConfig, info: Grid) {
    const added = graphAddition(definitionId, target, instanceId, base);
    const toRects = (items: Tile[]) => Object.fromEntries(items.filter(placed).map(tile => [tile.id, tile.rect]));
    return buildPreview('graphs', instanceId, target, added && toRects(added.items), toRects(base.grids.graphs.items), () => {
      if (added && isCurrentGeometry('graphs', base, info)) commitGraph(added);
    }, 0, boundsFor('graphs', base));
  }

  function startTile(event: PointerEvent<HTMLElement>, zone: GridId, tile: Tile, chart: boolean, edge?: ResizeEdge) {
    const base = current.current, info = currentInformation.current;
    const grid = refs[zone].current;
    const owner = event.currentTarget.closest<HTMLElement>('[data-window-id]');
    const latestGrid = editableGrid(zone);
    const latest = latestGrid.items.find(item => item.id === tile.id);
    if (!grid || !owner || (zone === 'information' && panelFocus.expanded)
      || !isCurrentGeometry(zone, base, info) || latestGrid.presentation !== gridAt(zone).presentation
      || !latest?.visible || !sameRect(latest.rect, tile.rect) || latest.chartOnly !== tile.chartOnly
      || (latestGrid.presentation === 'grid' && !placed(latest))
      || (!edge && chart && !(event.target instanceof Element && event.target.closest('.op-tile-title')))) return;
    const metricId = definition(tile);
    const canLink = (zone === 'cards' || zone === 'markets') && catalogue[zone].some(entry => entry.id === metricId && 'chart' in entry && entry.chart);
    const graphId = canLink && base.grids.graphs.items.some(item => item.id === metricId) ? crypto.randomUUID() : metricId;
    let lastTarget = '', lastLinked: GridPreview | undefined;
    begin(event, {
      grid, owner, rect: latest.rect, edge, bounds: boundsFor(zone, base), minimum: tileMinimum(latest), label: label(zone, tile.id), reject,
      propose: next => place(zone, tile.id, next, edge ? 'resize' : 'move', base, info),
      external: canLink ? point => {
        const target = targetCell(graphs.current, point);
        if (!target) { lastTarget = ''; return; }
        const key = target.x + ':' + target.y;
        if (key !== lastTarget) { lastTarget = key; lastLinked = linkPreview(metricId, graphId, target, base, info); }
        return lastLinked;
      } : undefined,
      flowTarget: latestGrid.presentation !== 'grid' ? point => {
        const target = document.elementFromPoint?.(point.x, point.y)?.closest<HTMLElement>('[data-window-id]');
        return target?.parentElement === grid ? target.dataset.windowId : undefined;
      } : undefined,
      reorder: target => reorder(zone, tile.id, target, base, info),
    });
  }

  function startOuter(event: PointerEvent<HTMLElement>, id: Region, edge?: ResizeEdge) {
    const base = current.current, info = currentInformation.current;
    const grid = outer.current;
    const owner = event.currentTarget.closest<HTMLElement>('[data-window-id]');
    if (!grid || !owner || expanded || !fitted || !isCurrentGeometry('outer', base, info)
      || base.hidden.includes(id) || !sameRect(base.outer[id], config.outer[id])) return;
    begin(event, {
      grid, owner, edge, bounds: fixedBounds, rect: base.outer[id], minimum: unitSize, label: labels[id], reject,
      propose: next => place('outer', id, next, edge ? 'resize' : 'move', base, info),
    });
  }

  function visibility(id: Region) {
    if (id === expanded) changeFocus(id, 'restore');
    if (!apply(base => ({ ...base, hidden: base.hidden.includes(id) ? base.hidden.filter(value => value !== id) : [...base.hidden, id] }))) return;
    if (expanded === id || minimized.includes(id)) changeFocus(id, 'restore');
  }

  function openEntitySettings(id: Region) {
    setGeometryNotice('');
    setEntitySettings(id);
  }

  function openItemMenu(grid: GridId, id: string) {
    setGeometryNotice('');
    setMenu({ grid, id });
  }

  function openCatalogue(id: GridId) {
    setNotice('');
    setCatalogueId(id);
  }

  function changePresentation(id: Region, presentation: Grid['presentation']) {
    setGeometryNotice('');
    apply(base => {
      const grid = base.grids[id];
      const items = id === 'graphs' && presentation === 'grid' && grid.presentation !== 'grid'
        ? arrangeItems(grid.items, innerBounds(base.outer[id], grid.subdivision), undefined, 'restore')! : grid.items;
      return { ...base, grids: { ...base.grids, [id]: { ...grid, items, presentation } } };
    });
  }

  function gridBody(id: GridId) {
    const grid = gridAt(id);
    const panelExpanded = id === 'information' ? panelFocus.expanded : undefined;
    const presentation = panelExpanded ? 'grid' : grid.presentation;
    const items = grid.items.filter(tile => (presentation === 'grid' ? placed(tile) : tile.visible)
      && (id !== 'information' || (!panelFocus.minimized.includes(tile.id) && (!panelExpanded || panelExpanded === tile.id))));
    if (grid.presentation === 'grid') items.sort((a, b) => a.rect.y - b.rect.y || a.rect.x - b.rect.x);
    const canResize = !geometryLocked && !panelExpanded && presentation === 'grid';
    const bounds = boundsFor(id);
    const focused = expanded === id || !!panelExpanded;
    const spanTotal = items.reduce((sum, tile) => sum + tile.rect.w, 0);
    if (presentation === 'table') {
      const change = (table: TableSettings) => id === 'information' ? applyInformation(base => ({ ...base, table }))
        : apply(base => ({ ...base, grids: { ...base.grids, [id]: { ...base.grids[id], table } } }));
      return <div className="op-inner op-table-area">
        {items.length ? <WorkspaceTable name={labels[id]} settings={grid.table ?? defaultTable} change={change} rows={items.map(tile => {
          const metric = catalogue[id].find(entry => entry.id === definition(tile))!;
          const timeframe = id === 'information' ? defaultPeriod : itemTimeframe(config, id, tile as WorkspaceTile, defaultPeriod);
          const reading = id === 'information' ? {
            raw: null, value: 'Unavailable', exact: 'Unavailable', unit: '', change: '', source: '', status: 'Planned analysis', time: '',
          } : content.reading(metric, timeframe);
          return { ...reading, id: tile.id, name: metric.title, actions: () => openItemMenu(id, tile.id),
            inspect: id === 'information' ? undefined : () => tile.chartOnly
              ? setRetainedChart({ region: id, item: tile as WorkspaceTile }) : setDetail({ metric, timeframe }) };
        })} /> : <div className="op-no-items"><button onClick={() => openCatalogue(id)}><Plus size={15} /> {t("Add items")}</button></div>}
      </div>;
    }
    return <div className={'op-inner op-' + presentation} data-columns={bounds.w} data-rows={bounds.h}
      data-focused={focused || undefined}
      style={{ '--op-columns': bounds.w, '--op-rows': bounds.h, '--op-track-gaps': Math.max(0, items.length - 1) } as CSSProperties} ref={refs[id]}>
      {items.map(tile => {
        const metric: Metric = catalogue[id].find(entry => entry.id === definition(tile))!;
        const chart = id === 'graphs' || tile.chartOnly;
        const linkedDetail = !chart && id !== 'information';
        const openMenu = () => openItemMenu(id, tile.id);
        const period = id === 'information' ? defaultPeriod : itemTimeframe(config, id, tile as WorkspaceTile, defaultPeriod);
        const inspect = () => setDetail({ metric, timeframe: period });
        const chartKey = id + ':' + tile.id;
        return <article key={tile.id} className={'op-tile' + (chart ? ' op-tile-chart' : '') + (tile.chartOnly ? ' op-converted-chart' : '')}
          data-window-id={tile.id} data-window-zone={id} data-drag-surface={!geometryLocked && !chart ? 'card' : undefined}
          style={{ ...placement(panelExpanded ? { x: 0, y: 0, ...fixedBounds } : tile.rect),
            '--op-proportion': tile.rect.w / spanTotal, '--op-row-weight': tile.rect.h } as CSSProperties} tabIndex={0} aria-label={t(metric.title)}
          aria-describedby={!geometryLocked ? shortcuts : undefined}
          onPointerDown={event => startTile(event, id, tile, chart)}
          onClick={event => { if (linkedDetail && !interactiveTarget(event.target)) inspect(); }}
          onKeyDown={event => {
            if (event.target === event.currentTarget && (event.key === 'Enter' || (event.shiftKey && event.key === 'F10'))) {
              event.preventDefault();
              if (linkedDetail && event.key === 'Enter') inspect();
              else openMenu();
            }
            const latestGrid = editableGrid(id);
            const enabled = !geometryLocked && !panelExpanded;
            if (enabled && event.target === event.currentTarget && latestGrid.presentation !== 'grid' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
              const step = event.key === (latestGrid.presentation === 'list' ? 'ArrowUp' : 'ArrowLeft') ? -1
                : event.key === (latestGrid.presentation === 'list' ? 'ArrowDown' : 'ArrowRight') ? 1 : 0;
              if (step) {
                event.preventDefault();
                const visible = latestGrid.items.filter(item => item.visible && (id !== 'information' || !panelFocus.minimized.includes(item.id)));
                const target = visible[visible.findIndex(item => item.id === tile.id) + step];
                if (target) reorder(id, tile.id, target.id, current.current, currentInformation.current).commit?.();
              }
            } else if (latestGrid.presentation === 'grid' && getComputedStyle(event.currentTarget.parentElement!).display !== 'flex') {
              const latest = latestGrid.items.find(item => item.id === tile.id && placed(item));
              if (latest) keyboardPlacement(event, latest.rect, tileMinimum(latest), enabled,
                (rect, operation) => keyboardOrMenu(id, tile.id, latest.rect, rect, operation), boundsFor(id, current.current));
            }
          }}
          onContextMenu={event => {
            if (!interactiveTarget(event.target)) {
              event.preventDefault();
              openMenu();
            }
          }}>
          <div className="op-tile-content">
            {id === 'information' ? <EntityHeader title={metric.title} settings={openMenu}
              data-drag-surface={panelExpanded || geometryLocked ? undefined : 'header'} period={informationPeriod(tile, metric.title)}
              maximize={<ActionButton label={(panelExpanded ? 'Restore ' : 'Maximize ') + metric.title}
                focusAction={(panelExpanded ? 'panel-restore:' : 'panel-maximize:') + tile.id}
                onClick={() => changePanelFocus(tile.id, panelExpanded ? 'restore' : 'maximize')}>{panelExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</ActionButton>}
              minimize={<ActionButton label={'Minimize ' + metric.title} onClick={() => changePanelFocus(tile.id, 'minimize')}><Minus size={14} /></ActionButton>}
              hide={<ActionButton label={'Hide ' + metric.title} onClick={() => panelVisibility(tile.id)}><EyeOff size={14} /></ActionButton>} />
              : <div className="op-tile-title" data-drag-surface={!geometryLocked ? 'header' : undefined}>
              <h3 title={t(metric.title)}>{t(metric.title)}</h3>
              <div className="op-item-actions"><ActionButton label={'Actions for ' + metric.title} onClick={openMenu}><Ellipsis size={14} /></ActionButton></div>
            </div>}
            {chart ? content.chart({ metric, chartKey, size: tile.rect, converted: tile.chartOnly,
              timeframe: period, settings: openMenu,
              ...(id !== 'information' && { periodOverride: explicitTimeframe(config, id, tile as WorkspaceTile),
                changePeriod: (value: Timeframe | null) => changeItemPeriod(id, tile.id, value) }) })
              : id === 'information' ? <p>{t("Planned analysis")}</p> : content.card(metric, period)}
          </div>
          {canResize && <ResizeHandles start={(event, edge) => startTile(event, id, tile, chart, edge)} />}
        </article>;
      })}
      {!items.length && <div className="op-no-items"><button onClick={() => openCatalogue(id)}><Plus size={15} /> {t('Add {name}', { name: t(id === 'information' ? 'Information panels' : labels[id]) })}</button></div>}
    </div>;
  }

  const activeMenu = menu && gridAt(menu.grid).items.find(tile => tile.id === menu.id);
  const menuMetric: Metric | undefined = menu && activeMenu ? catalogue[menu.grid].find(metric => metric.id === definition(activeMenu)) : undefined;
  const tableOrder = menu && gridAt(menu.grid).presentation === 'table'
    ? gridAt(menu.grid).items.filter(tile => tile.visible && (menu.grid !== 'information' || !panelFocus.minimized.includes(tile.id)))
    : undefined;
  const tableIndex = tableOrder && menu ? tableOrder.findIndex(tile => tile.id === menu.id) : -1;

  return <>
    {workspaceId && <div className="op-primary" ref={primary} data-fitted={fitted} data-workspace-id={workspaceId} data-focus-mode={expanded || undefined}>
      <header className="op-section-title" ref={header} tabIndex={-1}>
        <h2>{t('Workspace {id}', { id: workspaceId.toUpperCase() })}</h2>
        <div className="op-actions">
          <ActionButton label="Workspace layout settings" onClick={() => { setNotice(''); setLayoutSettings(true); }}><LayoutGrid size={16} /></ActionButton>
          <ActionButton label={config.locked ? 'Unlock layout' : 'Lock layout'} pressed={config.locked} onClick={() => apply(base => ({ ...base, locked: !base.locked }))}>{config.locked ? <Lock size={16} /> : <Unlock size={16} />}</ActionButton>
          <Templates kind="workspace" page={scope} scope={scope + ':' + workspaceId} snapshot={() => snapshotPrimary(config, asset)}
            valid={(value): value is PrimaryConfig => validPrimary(value, asset, page)}
            load={value => loadWorkspace(value, 'Workspace template loaded.')}
            reset={() => loadWorkspace(defaults, 'Workspace restored to defaults.')} resetControl={requestTemplateReset} />
          {minimized.map(region => <button key={region} type="button" data-focus-action={'restore:' + region}
            aria-label={controlLabel(t, 'Restore ' + labels[region].toLowerCase())} onClick={() => changeFocus(region, 'restore')}>{t(labels[region])}</button>)}
        </div>
      </header>
      <div className="op-workspace-meta" ref={meta}>
        <span>{asset.symbols[1]} <span aria-hidden="true">·</span> {t(mode === 'demo' ? 'Demo data' : 'Empty data mode')}</span>
        {workspaceId === '1a' && page.calculator && <a href="#calculator-top" onClick={event => { event.preventDefault(); document.getElementById('calculator-top')?.focus(); }}>{t("Open calculator")}</a>}
        <span role="status" aria-atomic="true">{notice && t(notice)}</span>
      </div>
      <p id={shortcuts} className="op-visually-hidden">{t("Use arrow keys to move. Hold Shift to resize the right or bottom edge. Hold Shift and Alt for the left or top edge. Press Shift F10 for actions.")}</p>
      <div className={'op-outer' + (expanded ? ' op-region-expanded' : '')} ref={outer}>
        {regions.map(id => !config.hidden.includes(id) && !minimized.includes(id) && (!expanded || expanded === id) &&
          <section className="op-region" aria-label={t(labels[id])} key={id} data-window-id={id} data-window-zone="outer"
            style={expanded ? {} : placement(config.outer[id])}>
              <EntityHeader title={labels[id]} settings={() => openEntitySettings(id)} period={sharedPeriod(id)}
                search={<ActionButton label={'Search ' + labels[id].toLowerCase()} onClick={() => openCatalogue(id)}><Search size={14} /></ActionButton>}
                maximize={<ActionButton label={(expanded ? 'Restore ' : 'Maximize ') + labels[id].toLowerCase()}
                  focusAction={(expanded ? 'restore:' : 'maximize:') + id}
                  onClick={() => changeFocus(id, expanded ? 'restore' : 'maximize')}>{expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</ActionButton>}
                minimize={<ActionButton label={'Minimize ' + labels[id].toLowerCase()} onClick={() => changeFocus(id, 'minimize')}><Minus size={14} /></ActionButton>}
                hide={<ActionButton label={'Hide ' + labels[id].toLowerCase()} onClick={() => visibility(id)}><EyeOff size={14} /></ActionButton>}
                tabIndex={0} data-drag-surface={fitted && !geometryLocked && !expanded ? 'header' : undefined}
              aria-describedby={fitted && !geometryLocked && !expanded ? shortcuts : undefined}
              onPointerDown={event => startOuter(event, id)}
              onKeyDown={event => {
                if (event.target === event.currentTarget && event.shiftKey && event.key === 'F10') {
                  event.preventDefault(); openEntitySettings(id);
                }
                const latest = current.current;
                keyboardPlacement(event, latest.outer[id], unitSize, fitted && !latest.locked && !expanded,
                  (rect, operation) => keyboardOrMenu('outer', id, latest.outer[id], rect, operation));
              }}
              onContextMenu={event => {
                if (!interactiveTarget(event.target)) { event.preventDefault(); openEntitySettings(id); }
              }} />
            {gridBody(id)}
            {config.grids[id].items.some(item => item.overflow) && <button type="button" className="op-overflow-link" onClick={() => setRetained(id)}>
              {t('{count} in overflow', { count: config.grids[id].items.filter(item => item.overflow).length })}
            </button>}
            {fitted && !geometryLocked && !expanded && <ResizeHandles start={(event, edge) => startOuter(event, id, edge)} />}
          </section>)}
        {config.hidden.length === regions.length && <button className="op-restore" onClick={() => apply(base => ({ ...base, hidden: [] }))}>{t("Show workspace sections")}</button>}
      </div>
    </div>}
    {!workspaceId && <section className="op-information" aria-label={t("Workspace 2")} data-focus-mode={panelFocus.expanded || undefined}>
      <header className="op-section-title"><h2>{t("Workspace 2")}</h2><div className="op-actions">
        <ActionButton label="Search information panels" onClick={() => openCatalogue('information')}><Search size={16} /></ActionButton>
        <ActionButton label={geometryLocked ? 'Unlock layout' : 'Lock layout'} pressed={geometryLocked}
          onClick={() => applyInformation(base => ({ ...base, locked: !base.locked }))}>{geometryLocked ? <Lock size={16} /> : <Unlock size={16} />}</ActionButton>
        {panelFocus.minimized.filter(id => informationGrid.items.some(item => item.id === id && item.visible)).map(id =>
          <button key={id} type="button" data-focus-action={'panel-restore:' + id}
            aria-label={controlLabel(t, 'Restore ' + label('information', id))} onClick={() => changePanelFocus(id, 'restore')}>{t(label('information', id))}</button>)}
        <label>{t("Presentation")} <select aria-label={t("Workspace 2 presentation")} value={informationGrid.presentation} onChange={event => {
          applyInformation(base => ({ ...base, presentation: event.target.value as Grid['presentation'] }), 'Presentation updated.');
        }}>{scalarPresentations.map(value => <option key={value} value={value}>{t(presentationNames[value])}</option>)}</select></label>
      </div></header>
      {notice && <p role="status">{t(notice)}</p>}
      {gridBody('information')}
    </section>}
    <GridPreviewLayer store={preview} grids={refs}
      destination={(zone, rect) => gridAt(zone).items.find(tile => placed(tile) && sameRect(tile.rect, rect))?.id} />
    {layoutSettings && <Modal title="Workspace layout" close={() => setLayoutSettings(false)}>
      <div className="op-layout-settings">
        <div className="op-actions">{regions.map(id => <button key={id} onClick={() => visibility(id)} aria-pressed={!config.hidden.includes(id)}>
          {config.hidden.includes(id) ? <EyeOff size={14} /> : <Eye size={14} />}{t(labels[id])}
        </button>)}</div>
        <div className="op-actions">
          <label><input type="checkbox" checked={config.syncRange} onChange={event => apply(base => ({ ...base, syncRange: event.target.checked }))} /> {t("Sync chart ranges")}</label>
          <label><input type="checkbox" checked={config.syncCrosshair} onChange={event => apply(base => ({ ...base, syncCrosshair: event.target.checked }))} /> {t("Sync crosshairs")}</label>
        </div>
        <button onClick={() => {
          if (!window.confirm(t('Reset this workspace to its defaults?'))) return;
          setLayoutSettings(false);
          requestTemplateReset.current?.();
        }}>{t("Reset current workspace")}</button>
        {notice && <p role="status">{t(notice)}</p>}
      </div>
    </Modal>}
    {entitySettings && <Modal title={labels[entitySettings] + ' settings'} close={() => setEntitySettings(undefined)}>
      <div className="op-layout-settings">
        <label className="op-presentation">{t("Presentation")}<select value={config.grids[entitySettings].presentation} onChange={event => changePresentation(entitySettings, event.target.value as Grid['presentation'])}>
            {(entitySettings === 'graphs' ? presentations : scalarPresentations).map(value => <option key={value} value={value}>{t(presentationNames[value])}</option>)}
          </select>
        </label>
        {sharedPeriod(entitySettings)}
        <div className="op-actions">
          <button onClick={() => { openCatalogue(entitySettings); setEntitySettings(undefined); }}>{controlLabel(t, 'Search ' + labels[entitySettings].toLowerCase())}</button>
          <button onClick={() => { changeFocus(entitySettings, expanded ? 'restore' : 'maximize'); setEntitySettings(undefined); }}>{t(expanded ? 'Restore' : 'Maximize')}</button>
          <button onClick={() => { changeFocus(entitySettings, 'minimize'); setEntitySettings(undefined); }}>{t("Minimize")}</button>
          <button onClick={() => { visibility(entitySettings); setEntitySettings(undefined); }}>{t("Hide")}</button>
        </div>
        {expanded && <p>{t("Position and size use the normal workspace grid. Edits that displace other items are rejected.")}</p>}
        {!geometryLocked && <PositionActions rect={config.outer[entitySettings]} minimum={unitSize}
          apply={(rect, operation) => keyboardOrMenu('outer', entitySettings, config.outer[entitySettings], rect, operation, setGeometryNotice)} />}
        <p className="op-geometry-feedback" role="status" aria-atomic="true">{geometryNotice && t(geometryNotice)}</p>
      </div>
    </Modal>}
    {catalogueId && <Catalogue title={catalogueId === 'information' ? 'Information panels' : labels[catalogueId]}
      close={() => setCatalogueId(undefined)} change={key => catalogueId === 'graphs' ? addChart(key) : toggleItem(catalogueId, key)}
      showVerb={catalogueId === 'graphs' ? 'Add graph for' : undefined}
      notice={notice} secondary={catalogueId === 'graphs' ? key => {
        const item = current.current.grids.graphs.items.find(item => item.definitionId === key && !item.visible);
        if (item) toggleItem('graphs', item.id);
      } : undefined} entries={catalogue[catalogueId].map(entry => {
        const matches = gridAt(catalogueId).items.filter(item => definition(item) === entry.id);
        if (catalogueId === 'graphs') return { ...entry, summary: matches.length ? matches.length + ' configured' : undefined,
          secondary: matches.some(item => !item.visible) ? 'Show hidden graph' : undefined };
        const tile = matches[0];
        return { ...entry, state: tile ? tile.visible ? 'Displayed' : 'Hidden' : 'Available' };
      })} />}
    {menu && activeMenu && menuMetric && <Modal title={menuMetric.title + ' actions'} close={() => setMenu(undefined)}>
      <div className="op-actions">
        {tableOrder && tableIndex !== -1 && ([-1, 1] as const).map(step => {
          const target = tableOrder[tableIndex + step];
          return <button key={step} disabled={geometryLocked || !target} onClick={() => {
            if (!target) return;
            reorder(menu.grid, menu.id, target.id, current.current, currentInformation.current).commit?.();
            setMenu(undefined);
          }}>{t(step === -1 ? 'Move item earlier' : 'Move item later')}</button>;
        })}
        {menu.grid !== 'graphs' && menu.grid !== 'information' && !activeMenu.chartOnly && <button onClick={() => {
          setDetail({ metric: menuMetric, timeframe: itemTimeframe(config, menu.grid as Region, activeMenu as WorkspaceTile, defaultPeriod) }); setMenu(undefined);
        }}>{t("Inspect metric")}</button>}
        <button onClick={() => { if (menu.grid === 'information') panelVisibility(menu.id); else toggleItem(menu.grid, menu.id); setMenu(undefined); }}>{t("Hide")}</button>
        <button onClick={() => { updateGrid(menu.grid, editableGrid(menu.grid).items.filter(item => item.id !== menu.id), 'Item removed.'); setMenu(undefined); }}>{t("Remove")}</button>
        {menu.grid === 'graphs' && <button onClick={() => {
          const source = current.current.grids.graphs.items.find(item => item.id === menu.id);
          const added = source && graphAddition(definition(source));
          if (added && commitGraph(added, source)) setMenu(undefined);
          else setGeometryNotice('Graphs is full or there is no safe placement.');
        }}>{t("Duplicate graph")}</button>}
        {menu.grid === 'information' && <>
          <button onClick={() => { changePanelFocus(menu.id, panelFocus.expanded === menu.id ? 'restore' : 'maximize'); setMenu(undefined); }}>
            {t(panelFocus.expanded === menu.id ? 'Restore' : 'Maximize')}
          </button>
          <button onClick={() => { changePanelFocus(menu.id, 'minimize'); setMenu(undefined); }}>{t("Minimize")}</button>
          {informationPeriod(activeMenu, menuMetric.title)}
        </>}
        {menuMetric.chart && (menu.grid === 'cards' || menu.grid === 'markets') && <>
          <button onClick={() => { if (addChart(definition(activeMenu))) setMenu(undefined); }}><ChartNoAxesCombined size={15} /> {t("Add linked chart")}</button>
          <button disabled={geometryLocked} onClick={() => {
            const region = menu.grid;
            if (region !== 'cards' && region !== 'markets') return;
            const base = current.current;
            if (base.locked) return;
            const items = base.grids[region].items;
            const tile = items.find(item => item.id === menu.id);
            if (!tile) return;
            const next = convertTile(items.filter(placed), menu.id, boundsFor(region, base));
            if (next && (!expanded || next.every(candidate => candidate.id === menu.id
              || sameRect(candidate.rect, items.find(item => item.id === candidate.id)!.rect)))) { updateGrid(region, items.map(item => {
              const converted = next.find(candidate => candidate.id === item.id);
              return converted ? { ...item, ...converted, preferred: converted.rect } : item;
            }), tile.chartOnly ? 'Compact card restored.' : 'Card converted to chart.'); setMenu(undefined); }
            else setGeometryNotice('No room for a 2 × 2 chart with all visible cards. Resize or hide a card explicitly.');
          }}>{t(activeMenu.chartOnly ? 'Restore compact card' : 'Convert to chart')}</button>
        </>}
      </div>
      {menu.grid !== 'information' && (menuMetric.chart || menuMetric.unit) &&
        <TimeframeControl label={menuMetric.title + ' individual timeframe'} follow
          value={explicitTimeframe(config, menu.grid, activeMenu as WorkspaceTile)}
          change={value => changeItemPeriod(menu.grid as Region, menu.id, value)} />}
      {!geometryLocked && placed(activeMenu)
        && <PositionActions rect={activeMenu.rect} minimum={tileMinimum(activeMenu)} bounds={boundsFor(menu.grid)}
        apply={(rect, operation) => keyboardOrMenu(menu.grid, menu.id, activeMenu.rect, rect, operation, setGeometryNotice)} />}
      <p className="op-geometry-feedback" role="status" aria-atomic="true">{geometryNotice && t(geometryNotice)}</p>
    </Modal>}
    {detail && <Modal title={detail.metric.title} close={() => setDetail(undefined)} className="op-detail">
      {content.details(detail.metric, detail.timeframe)}
      {detail.metric.chart && content.chart({ metric: detail.metric, chartKey: 'detail:' + detail.metric.id, detail: true,
        timeframe: detail.timeframe })}
      <Link className="op-detail-link" to={assetPath(asset, asset.pages.find(item => item.id === (detail.metric.detail ?? 'overview')))} onClick={() => setDetail(undefined)}>{t("Open full page")}</Link>
      {topicForMetric(detail.metric.id) && <Link className="op-detail-link" to={'/academy/' + topicForMetric(detail.metric.id)}
        onClick={() => setDetail(undefined)}>{t('Learn about this metric')}</Link>}
    </Modal>}
    {retained && <Modal title={labels[retained] + ' overflow'} close={() => setRetained(undefined)}>
      <p>{t("These items and their settings are retained. Grid placement resumes when space is available.")}</p>
      <ul>{config.grids[retained].items.filter(item => item.overflow).map(item => <li key={item.id}>
        {label(retained, item.id)} <button onClick={() => { openItemMenu(retained, item.id); setRetained(undefined); }}>{t("Item actions")}</button>
        {(retained === 'graphs' || item.chartOnly) && <button onClick={() => {
          setRetainedChart({ region: retained, item }); setRetained(undefined);
        }}>{t("Open retained chart")}</button>}
      </li>)}</ul>
    </Modal>}
    {retainedChart && <Modal title={label(retainedChart.region, retainedChart.item.id)} className="op-chart-dialog"
      close={() => setRetainedChart(undefined)}>
      {(() => {
        const { region, item } = retainedChart;
        const metric = catalogue[region].find(entry => entry.id === item.definitionId);
        return metric && content.chart({ metric, chartKey: region + ':' + item.id,
          timeframe: itemTimeframe(config, region, item, defaultPeriod) });
      })()}
    </Modal>}
    {!!overflowNotice && <Modal title="Items retained in overflow" close={() => setOverflowNotice(0)}>
      <p>{t(overflowNotice === 1 ? '{count} item was retained with settings. Use the overflow control to find them.'
        : '{count} items were retained with settings. Use the overflow control to find them.', { count: overflowNotice })}</p>
      <div className="op-actions"><button onClick={() => setOverflowNotice(0)}>{t("OK")}</button>
        <button onClick={() => {
          sessionSuppressed = true;
          try { browserStorage.setItem(overflowPreference, 'hidden'); } catch { setNotice('Notice suppressed for this session.'); }
          setOverflowNotice(0);
        }}>{t("Do not show again")}</button></div>
    </Modal>}
  </>;
}
