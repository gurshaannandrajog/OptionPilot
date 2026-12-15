import { bounded, defaultOuter, fits, gridIds, presentations, regions, scalarPresentations, showTile } from './grid';
import type { GridId } from './grid';
import { validTable } from './tableSettings';
import type { Grid, Layout, Rect, Tile } from './grid';
import { chartTypes, colors, defaultChart, indicatorGraphId, indicatorIds, overlayIds, scales, timeframes } from './chartConfig';
import type { ChartConfig } from './chartConfig';
import type { Asset, WorkspacePage } from './registry';

export interface DashboardConfig extends Layout {
  charts: Record<string, ChartConfig>;
  syncRange: boolean;
  syncCrosshair: boolean;
  marketTimeframe: typeof timeframes[number];
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const choice = (values: readonly string[], candidate: unknown) => typeof candidate === 'string' && values.includes(candidate);
const unique = <T>(values: T[]) => new Set(values).size === values.length;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const period = (value: unknown) => finite(value) && Number.isInteger(value) && value >= 1 && value <= 500;
const optionalNumbers = (entry: Record<string, unknown>, names: readonly string[]) =>
  names.every(name => entry[name] === undefined || finite(entry[name]));
const indicatorParameters = (entry: Record<string, unknown>) =>
  period(entry.period) && optionalNumbers(entry, ['slow', 'signal', 'stochastic', 'k', 'd']);

function validRect(value: unknown): value is Rect {
  return record(value) && bounded(value as unknown as Rect);
}

export function validChart(value: unknown): value is ChartConfig {
  if (!record(value) || !choice(chartTypes, value.type) || !choice(timeframes, value.timeframe)
    || !choice(scales, value.scale) || typeof value.grid !== 'boolean' || typeof value.crosshair !== 'boolean') return false;
  if (value.study !== undefined && (!record(value.study) || !indicatorParameters(value.study) || !choice(colors, value.study.color))) return false;
  const { indicators, overlays, levels } = value;
  return Array.isArray(indicators) && indicators.length <= indicatorIds.length
    && indicators.every(item => record(item) && choice(indicatorIds, item.id) && choice(colors, item.color)
      && typeof item.visible === 'boolean' && indicatorParameters(item)
      && choice(['compact', 'normal', 'large'], item.height))
    && unique(indicators.map(item => item.id))
    && Array.isArray(overlays) && overlays.length <= overlayIds.length
    && overlays.every(item => record(item) && choice(overlayIds, item.id) && choice(colors, item.color) && typeof item.visible === 'boolean'
      && optionalNumbers(item, ['period', 'multiplier']))
    && unique(overlays.map(item => item.id))
    && Array.isArray(levels) && levels.length <= 20
    && levels.every(level => record(level) && finite(level.price) && typeof level.label === 'string' && level.label.length <= 60);
}

function validGrid(value: unknown, id: GridId, known: ReadonlySet<string>, convertible: ReadonlySet<string>): value is Grid {
  if (!record(value) || !choice(id === 'graphs' ? presentations : scalarPresentations, value.presentation)
    || (value.table !== undefined && (id === 'graphs' || !validTable(value.table)))
    || (value.locked !== undefined && (id !== 'information' || typeof value.locked !== 'boolean')) || !Array.isArray(value.items)
    || value.items.length > known.size) return false;
  const ids = new Set<string>();
  const occupied: Rect[] = [];
  for (const tile of value.items) {
    if (!record(tile) || typeof tile.id !== 'string' || !known.has(tile.id) || ids.has(tile.id)
      || typeof tile.visible !== 'boolean' || typeof tile.chartOnly !== 'boolean' || !validRect(tile.rect)
      || (tile.informationPeriod !== undefined && tile.informationPeriod !== '1D' && tile.informationPeriod !== '1W')
      || (tile.chartOnly && (!convertible.has(tile.id) || tile.rect.w < 2 || tile.rect.h < 2))) return false;
    ids.add(tile.id);
    if (tile.visible) {
      if (!fits(tile.rect, occupied)) return false;
      occupied.push(tile.rect);
    }
  }
  return true;
}

export function workspaceCatalogue(asset: Asset, page: WorkspacePage) {
  const metrics = page.metrics.flatMap(id => asset.metrics.filter(metric => metric.id === id));
  const graphs = [...asset.metrics, ...asset.markets].filter(metric => metric.chart);
  for (const indicator of asset.indicators ?? []) {
    const id = indicatorGraphId(indicator);
    if (!graphs.some(metric => metric.id === id)) {
      graphs.push({ id, title: indicator === 'DMI' ? 'DMI / ADX' : indicator, chart: true, study: indicator });
    }
  }
  return {
    cards: metrics,
    graphs,
    markets: asset.markets,
    information: page.panels.map((title, index) => ({ id: 'panel-' + index, title })),
  };
}

export function validDashboard(value: unknown, asset: Asset, page: WorkspacePage): value is DashboardConfig {
  if (!record(value) || !record(value.outer) || !record(value.grids) || !record(value.charts)
    || typeof value.locked !== 'boolean' || typeof value.syncRange !== 'boolean' || typeof value.syncCrosshair !== 'boolean'
    || !choice(timeframes, value.marketTimeframe) || !Array.isArray(value.hidden)
    || !value.hidden.every(region => choice(regions, region)) || !unique(value.hidden)) return false;
  const catalogue = workspaceCatalogue(asset, page);
  const chartIds = new Set(catalogue.graphs.map(metric => metric.id));
  const occupied: Rect[] = [];
  for (const region of regions) {
    const rect = value.outer[region];
    if (!validRect(rect) || !fits(rect, occupied)) return false;
    occupied.push(rect);
  }
  for (const id of gridIds) {
    const known = new Set(catalogue[id].map(entry => entry.id));
    const convertible = id === 'cards' || id === 'markets' ? chartIds : new Set<string>();
    if (!validGrid(value.grids[id], id, known, convertible)) return false;
  }
  const validKeys = new Set([
    ...catalogue.cards.filter(metric => metric.chart).map(metric => 'cards:' + metric.id),
    ...catalogue.markets.filter(metric => metric.chart).map(metric => 'markets:' + metric.id),
    ...catalogue.graphs.map(metric => 'graphs:' + metric.id),
  ]);
  return Object.entries(value.charts).every(([id, config]) => validKeys.has(id) && validChart(config));
}

function fill(ids: string[], presentation: Grid['presentation'] = 'grid'): Grid {
  const items = ids.reduce<Tile[]>((current, id) => showTile(current, id) ?? current, []);
  return { items, presentation };
}

export function defaultDashboard(asset: Asset, page: WorkspacePage): DashboardConfig {
  const group = fill(page.metrics.slice(0, 6));
  const graph = page.metrics.find(id => asset.metrics.some(metric => metric.id === id && metric.chart)) ?? asset.defaults.chart;
  return {
    outer: defaultOuter,
    hidden: [],
    locked: false,
    charts: {},
    syncRange: false,
    syncCrosshair: false,
    marketTimeframe: '1D',
    grids: {
      cards: group,
      graphs: { presentation: 'grid', items: [{ id: graph, visible: true, chartOnly: false, rect: { x: 0, y: 0, w: 3, h: 3 } }] },
      markets: fill(asset.markets.slice(0, asset.defaults.watchlistSize).map(metric => metric.id), 'list'),
      information: fill(page.panels.map((_, i) => 'panel-' + i)),
    },
  };
}

export function normalizeDashboard(value: DashboardConfig): DashboardConfig {
  // The previous selector saved its rectangles. Coordinates remain authoritative.
  // Drop any legacy labels without rewriting stored templates or resetting preferences.
  const config = { ...value } as DashboardConfig & { preset?: unknown; layoutPreset?: unknown };
  delete config.preset;
  delete config.layoutPreset;
  return config;
}

export function snapshotDashboard(config: DashboardConfig, asset: Asset): DashboardConfig {
  const charts = { ...config.charts };
  for (const grid of regions) {
    for (const tile of config.grids[grid].items) {
      if (grid !== 'graphs' && !tile.chartOnly) continue;
      const key = grid + ':' + tile.id;
      const timeframe = grid === 'markets' ? config.marketTimeframe : asset.defaults.timeframe;
      charts[key] ??= defaultChart(tile.id, timeframe);
    }
  }
  return { ...config, charts };
}
