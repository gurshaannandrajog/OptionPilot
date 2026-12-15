import { defaultDashboard, validChart, validDashboard, workspaceCatalogue } from './configuration';
import type { DashboardConfig } from './configuration';
import { defaultChart, timeframes } from './chartConfig';
import type { ChartConfig } from './chartConfig';
import { bounded, fits, fixedBounds, presentations, regions, scalarPresentations, tileMinimum, unitSize } from './grid';
import { validTable } from './tableSettings';
import type { TableSettings } from './tableSettings';
import type { Grid, Presentation, Rect, Region, Size, Tile } from './grid';
import { chooseSubdivision, innerBounds, projectRect, reflow } from './workspaceGeometry';
import type { Subdivision } from './workspaceGeometry';
import type { Asset, WorkspacePage } from './registry';

export const workspaceIds = ['1a', '1b'] as const;
export type WorkspaceId = typeof workspaceIds[number];
export const maxConfigured = 54;
export type Timeframe = ChartConfig['timeframe'];
export interface WorkspaceTile extends Tile { definitionId: string; preferred: Rect; overflow: boolean; timeframeOverride?: Timeframe | null }
export interface WorkspaceGrid { items: WorkspaceTile[]; presentation: Presentation; subdivision: Subdivision; table?: TableSettings }
export interface PrimaryConfig extends Omit<DashboardConfig, 'grids'> {
  grids: Record<Region, WorkspaceGrid>;
  timeframes?: Partial<Record<Region, Timeframe>>;
}
export interface DashboardState {
  version: 2;
  workspaces: Record<WorkspaceId, PrimaryConfig>;
  information: Grid;
  panelTitles: string[];
}
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;

export const dashboardKey = (scope: string) => 'optionpilot.platform.dashboard.last.v2:' + scope;
export const legacyDashboardKey = (scope: string) => 'optionpilot.platform.dashboard.last.v1:' + scope;

export function entityTimeframe(config: PrimaryConfig, region: Region, fallback: Timeframe): Timeframe {
  return config.timeframes?.[region] ?? (region === 'markets' ? config.marketTimeframe : fallback);
}

export function explicitTimeframe(config: PrimaryConfig, region: Region, item: WorkspaceTile): Timeframe | null {
  if (item.timeframeOverride !== undefined) return item.timeframeOverride;
  return region === 'graphs' || item.chartOnly ? config.charts[region + ':' + item.id]?.timeframe ?? null : null;
}

export function itemTimeframe(config: PrimaryConfig, region: Region, item: WorkspaceTile, fallback: Timeframe): Timeframe {
  return explicitTimeframe(config, region, item) ?? entityTimeframe(config, region, fallback);
}

export function resetTimeframeOverrides(config: PrimaryConfig, region: Region): PrimaryConfig {
  const grid = config.grids[region];
  return { ...config, grids: { ...config.grids, [region]: {
    ...grid, items: grid.items.map(item => ({ ...item, timeframeOverride: null })),
  } } };
}

export function addInstance(region: Region, items: readonly WorkspaceTile[], definitionId: string, id: string): WorkspaceTile | undefined {
  if (items.length >= maxConfigured || items.some(item => item.id === id || (region !== 'graphs' && item.definitionId === definitionId))) return;
  const rect = { x: 0, y: 0, ...unitSize };
  return { id, definitionId, rect, preferred: rect, visible: true, chartOnly: false, overflow: true, timeframeOverride: null };
}

export function arrangeItems(items: readonly WorkspaceTile[], bounds: Size, active?: { id: string; rect: Rect },
  packing: 'preserve' | 'compact' | 'restore' = 'preserve') {
  const enabled = items.filter(item => item.visible).map(item => ({
    id: item.id, rect: item.overflow ? undefined : item.rect, preferred: item.preferred, minimum: tileMinimum(item),
  }));
  let result = reflow(enabled, bounds, active, packing !== 'preserve');
  if (!result) return;
  if (packing === 'compact' && result.overflow.length) {
    const packed = reflow(enabled.map(({ id, preferred, minimum }) => ({
      id, minimum, preferred: { ...preferred, ...minimum },
    })), bounds, active);
    if (packed && packed.overflow.length < result.overflow.length) result = packed;
  }
  if (packing === 'restore' && result.overflow.length) {
    const packed = reflow(enabled.map(item => item.rect ? item : {
      ...item, preferred: { ...item.preferred, ...item.minimum },
    }), bounds);
    if (packed && packed.overflow.length < result.overflow.length) result = packed;
  }
  const placements = result.placements;
  return items.map(item => {
    if (!item.visible) return { ...item, overflow: false };
    const rect = placements[item.id];
    const preferred = item.id === active?.id ? active.rect : item.preferred;
    return rect ? { ...item, preferred, rect, overflow: false } : { ...item, preferred, overflow: true };
  });
}

export function changeGridBounds(grid: WorkspaceGrid, before: Size, after: Size, subdivision: Subdivision, compact = true): WorkspaceGrid {
  const source = innerBounds(before, grid.subdivision);
  const bounds = innerBounds(after, subdivision);
  const changedAxes = subdivision !== grid.subdivision;
  const items = changedAxes ? grid.items.map(item => ({
    ...item, rect: projectRect(item.rect, source, bounds), preferred: projectRect(item.preferred, source, bounds),
  })) : grid.items;
  return { ...grid, subdivision, items: arrangeItems(items, bounds, undefined, compact ? 'compact' : 'preserve')! };
}

function migrateGrid(grid: Grid, outer: Rect, empty: boolean): WorkspaceGrid {
  const subdivision = chooseSubdivision(outer, outer);
  const bounds = innerBounds(outer, subdivision);
  const items = empty ? [] : grid.items.map(item => {
    const rect = projectRect(item.rect, fixedBounds, bounds);
    return { ...item, definitionId: item.id, rect, preferred: rect, overflow: false };
  });
  return { subdivision, presentation: grid.presentation, items: arrangeItems(items, bounds, undefined, 'compact')!,
    ...(grid.table && { table: structuredClone(grid.table) }) };
}

export function analyticalTerminal(asset: Asset, page: WorkspacePage): DashboardState {
  const legacy = defaultDashboard(asset, page);
  return migrateDashboard({
    ...legacy,
    outer: {
      graphs: { x: 0, y: 0, w: 2, h: 3 },
      cards: { x: 2, y: 0, w: 1, h: 1 },
      markets: { x: 2, y: 1, w: 1, h: 2 },
    },
    grids: {
      ...legacy.grids,
      cards: { ...legacy.grids.cards, presentation: 'table' },
      markets: { ...legacy.grids.markets, presentation: 'table' },
    },
  }, asset, page);
}

export function migrateDashboard(legacy: DashboardConfig, asset: Asset, page: WorkspacePage): DashboardState {
  const defaults = defaultDashboard(asset, page);
  function primary(source: DashboardConfig, empty: boolean): PrimaryConfig {
    return {
      outer: structuredClone(source.outer), hidden: [...source.hidden], locked: source.locked,
      charts: structuredClone(source.charts), syncRange: source.syncRange, syncCrosshair: source.syncCrosshair,
      marketTimeframe: source.marketTimeframe,
      grids: {
        cards: migrateGrid(source.grids.cards, source.outer.cards, empty),
        graphs: migrateGrid(source.grids.graphs, source.outer.graphs, empty),
        markets: migrateGrid(source.grids.markets, source.outer.markets, empty),
      },
    };
  }
  return {
    version: 2, workspaces: { '1a': primary(legacy, false), '1b': primary(defaults, true) },
    information: structuredClone(legacy.grids.information), panelTitles: [...page.panels],
  };
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const includes = (values: readonly string[], value: unknown) => typeof value === 'string' && values.includes(value);
const validId = (value: unknown): value is string => typeof value === 'string'
  && /^[a-z0-9:_-]{1,120}$/.test(value) && value !== '__proto__' && value !== 'constructor';
const rectangle = (value: unknown): value is Rect => object(value)
  && bounded(value as unknown as Rect, { w: 64, h: 64 });

export function validPrimary(value: unknown, asset: Asset, page: WorkspacePage): value is PrimaryConfig {
  if (!object(value) || !object(value.outer) || !object(value.grids) || !object(value.charts)
    || !Array.isArray(value.hidden) || new Set(value.hidden).size !== value.hidden.length
    || !value.hidden.every(id => includes(regions, id)) || typeof value.locked !== 'boolean'
    || typeof value.syncRange !== 'boolean' || typeof value.syncCrosshair !== 'boolean'
    || !includes(timeframes, value.marketTimeframe)
    || (value.timeframes !== undefined && (!object(value.timeframes)
      || !Object.entries(value.timeframes).every(([key, period]) => includes(regions, key) && includes(timeframes, period))))) return false;
  const catalogue = workspaceCatalogue(asset, page);
  const outerPlaced: Rect[] = [];
  const chartKeys = new Set<string>();
  for (const region of regions) {
    const outer = value.outer[region], grid = value.grids[region];
    if (!rectangle(outer) || !fits(outer, outerPlaced) || !object(grid)
      || !includes(region === 'graphs' ? presentations : scalarPresentations, grid.presentation)
      || (grid.table !== undefined && (region === 'graphs' || !validTable(grid.table)))
      || (grid.subdivision !== 'wide' && grid.subdivision !== 'tall') || !Array.isArray(grid.items)
      || grid.items.length > maxConfigured) return false;
    outerPlaced.push(outer);
    const bounds = innerBounds(outer, grid.subdivision);
    const visible: Rect[] = [];
    const ids = new Set<string>(), used = new Set<string>();
    const definitions = new Map(catalogue[region].map(metric => [metric.id, metric]));
    for (const metric of catalogue[region]) if (metric.chart) chartKeys.add(region + ':' + metric.id);
    for (const item of grid.items) {
      if (!object(item) || !validId(item.id) || !validId(item.definitionId) || ids.has(item.id)
        || typeof item.visible !== 'boolean' || typeof item.overflow !== 'boolean'
        || typeof item.chartOnly !== 'boolean' || !rectangle(item.rect) || !rectangle(item.preferred)
        || (!item.visible && item.overflow)
        || (item.timeframeOverride != null && !includes(timeframes, item.timeframeOverride))) return false;
      const metric = definitions.get(item.definitionId);
      if (!metric || (region !== 'graphs' && used.has(metric.id))
        || (item.chartOnly && (region === 'graphs' || !metric.chart))) return false;
      if (item.visible && !item.overflow) {
        const minimum = tileMinimum({ chartOnly: item.chartOnly });
        if (item.rect.w < minimum.w || item.rect.h < minimum.h || !fits(item.rect, visible, bounds)) return false;
        visible.push(item.rect);
      }
      ids.add(item.id);
      used.add(item.definitionId);
      if (metric.chart) chartKeys.add(region + ':' + item.id);
    }
  }
  return Object.entries(value.charts).every(([key, chart]) => chartKeys.has(key) && validChart(chart));
}

function validInformation(value: unknown, asset: Asset, page: WorkspacePage): value is Grid {
  const legacy = defaultDashboard(asset, page);
  return validDashboard({ ...legacy, grids: { ...legacy.grids, information: value } }, asset, page);
}

export function validDashboardState(value: unknown, asset: Asset, page: WorkspacePage): value is DashboardState {
  if (!object(value) || value.version !== 2 || !object(value.workspaces)
    || Object.keys(value.workspaces).length !== workspaceIds.length
    || !Array.isArray(value.panelTitles) || !value.panelTitles.every(title => typeof title === 'string')
    || !validInformation(value.information, asset, page)) return false;
  return value.information.items.every(item => {
    const index = Number(item.id.slice('panel-'.length));
    return value.panelTitles instanceof Array && value.panelTitles[index] === page.panels[index];
  }) && workspaceIds.every(id => object(value.workspaces) && validPrimary(value.workspaces[id], asset, page));
}

export function replacePrimary(config: DashboardState, id: WorkspaceId, primary: PrimaryConfig, asset: Asset, page: WorkspacePage): DashboardState | undefined {
  return validPrimary(primary, asset, page) ? { ...config, workspaces: { ...config.workspaces, [id]: primary } } : undefined;
}

export function snapshotPrimary(primary: PrimaryConfig, asset: Asset): PrimaryConfig {
  const snapshot = structuredClone(primary);
  for (const region of regions) {
    for (const item of snapshot.grids[region].items) {
      if (region !== 'graphs' && !item.chartOnly) continue;
      const timeframe = itemTimeframe(snapshot, region, item, defaultChart(item.definitionId, asset.defaults.timeframe).timeframe);
      item.timeframeOverride = explicitTimeframe(snapshot, region, item);
      snapshot.charts[region + ':' + item.id] ??= defaultChart(item.definitionId, timeframe);
    }
  }
  return snapshot;
}

export function snapshotState(config: DashboardState, asset: Asset): DashboardState {
  return { ...structuredClone(config), workspaces: {
    '1a': snapshotPrimary(config.workspaces['1a'], asset), '1b': snapshotPrimary(config.workspaces['1b'], asset),
  } };
}

function readRecord(storage: StoragePort, key: string) {
  try {
    const raw = storage.getItem(key);
    return raw === null ? { exists: false } : { exists: true, data: JSON.parse(raw) as unknown };
  } catch { return { exists: true }; }
}

export function readDashboard(storage: StoragePort, scope: string, asset: Asset, page: WorkspacePage) {
  const current = readRecord(storage, dashboardKey(scope));
  if (validDashboardState(current.data, asset, page)) return { kind: 'current' as const, config: current.data };
  const old = readRecord(storage, legacyDashboardKey(scope));
  const legacy = validDashboard(old.data, asset, page) ? old.data : undefined;
  const config = migrateDashboard(legacy ?? defaultDashboard(asset, page), asset, page);
  return { config, kind: current.exists || (old.exists && !legacy) ? 'blocked' as const : legacy ? 'legacy' as const : 'missing' as const };
}

export function writeDashboard(storage: StoragePort, scope: string, config: DashboardState) {
  storage.setItem(dashboardKey(scope), JSON.stringify(config));
}
