import { describe, expect, it } from 'vitest';
import { defaultDashboard } from '../src/platform/configuration';
import { defaultChart } from '../src/platform/chartConfig';
import { assets } from '../src/platform/registry';
import { addInstance, dashboardKey, legacyDashboardKey, migrateDashboard, readDashboard, replacePrimary, validDashboardState, writeDashboard } from '../src/platform/workspaceState';

const asset = assets[0], page = asset.pages[0];
const scope = asset.id + '/' + page.id;
const legacy = defaultDashboard(asset, page);
const withChart = { ...legacy, charts: { 'graphs:price': defaultChart('price', '4h') } };
const fixture = () => migrateDashboard(withChart, asset, page);

describe('versioned workspace state', () => {
  it('migrates into 1A once, keeps information and chart settings, and initializes empty 1B', () => {
    const migrated = fixture();
    expect(migrated.version).toBe(2);
    expect(migrated).toEqual(fixture());
    expect(migrated.information).toEqual(legacy.grids.information);
    expect(migrated.workspaces['1a'].charts['graphs:price'].timeframe).toBe('4h');
    expect(Object.values(migrated.workspaces['1b'].grids).every(grid => grid.items.length === 0)).toBe(true);
    expect(validDashboardState(migrated, asset, page)).toBe(true);
  });

  it('preserves chart instance identity, forbids ordinary duplicates and enforces the configured cap', () => {
    const graph = fixture().workspaces['1a'].grids.graphs.items[0];
    let items = [graph];
    for (let index = 1; index < 54; index++) {
      const next = addInstance('graphs', items, graph.definitionId, 'repeat-' + index);
      expect(next).toBeDefined();
      items = [...items, next!];
    }
    expect(new Set(items.map(item => item.id)).size).toBe(54);
    expect(addInstance('graphs', items, graph.definitionId, 'extra')).toBeUndefined();
    const card = fixture().workspaces['1a'].grids.cards.items[0];
    expect(addInstance('cards', [{ ...card, chartOnly: true, visible: false }], card.definitionId, 'duplicate')).toBeUndefined();
    expect(addInstance('markets', [card], card.definitionId, 'duplicate')).toBeUndefined();
    for (const region of ['cards', 'markets'] as const) {
      let items: typeof card[] = [];
      for (let index = 0; index < 54; index++) {
        const id = 'synthetic-' + index;
        const next = addInstance(region, items, id, id)!;
        expect(next.definitionId).toBe(id);
        items = [...items, next];
      }
      expect(addInstance(region, items, 'extra', 'extra')).toBeUndefined();
    }
  });

  it('replaces only the selected primary after full validation', () => {
    const config = fixture();
    const changed = { ...config.workspaces['1b'], locked: true };
    const next = replacePrimary(config, '1b', changed, asset, page)!;
    expect(next.workspaces['1b']).toEqual(changed);
    expect(next.workspaces['1a']).toBe(config.workspaces['1a']);
    expect(next.information).toBe(config.information);
    expect(replacePrimary(config, '1b', { ...changed, outer: { ...changed.outer, cards: changed.outer.graphs } }, asset, page)).toBeUndefined();
  });

  it('keeps original v1 and calculator bytes and protects invalid current records', () => {
    const storage = new Map([[legacyDashboardKey(scope), JSON.stringify(withChart)], ['optionpilot.calculator.saved.v3', '{legacy}']]);
    const port = { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => { storage.set(key, value); } };
    const first = readDashboard(port, scope, asset, page);
    expect(first.kind).toBe('legacy');
    expect(storage.has(dashboardKey(scope))).toBe(false);
    writeDashboard(port, scope, first.config);
    expect(readDashboard(port, scope, asset, page).config).toEqual(first.config);
    expect(storage.get(legacyDashboardKey(scope))).toBe(JSON.stringify(withChart));
    expect(storage.get('optionpilot.calculator.saved.v3')).toBe('{legacy}');
    storage.set(dashboardKey(scope), '{broken');
    const recovered = readDashboard(port, scope, asset, page);
    expect(recovered.kind).toBe('blocked');
    expect(recovered.config).toEqual(first.config);
    expect(storage.get(dashboardKey(scope))).toBe('{broken');
    expect(() => writeDashboard({ ...port, setItem: () => { throw new Error('quota'); } }, scope, first.config)).toThrow('quota');
    expect(storage.get(dashboardKey(scope))).toBe('{broken');
  });

  it('uses meaningful panel compatibility for cross-page snapshots', () => {
    const config = fixture();
    expect(validDashboardState(config, asset, { ...page, id: 'equivalent' })).toBe(true);
    expect(validDashboardState(config, asset, { ...page, panels: page.panels.map(name => 'Other ' + name) })).toBe(false);
  });

  it('keeps the other workspace and information stable across seeded scoped updates', () => {
    let config = fixture();
    let seed = 0x0f710001;
    for (let index = 0; index < 250; index++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const target = seed & 1 ? '1a' : '1b';
      const other = target === '1a' ? '1b' : '1a';
      const before = structuredClone(config);
      const next = replacePrimary(config, target, { ...config.workspaces[target], locked: Boolean(seed & 4),
        syncRange: Boolean(seed & 16), syncCrosshair: Boolean(seed & 64) }, asset, page);
      expect(next?.workspaces[other]).toBe(config.workspaces[other]);
      expect(next?.information).toBe(config.information);
      expect(config).toEqual(before);
      config = next!;
    }
  });
});
