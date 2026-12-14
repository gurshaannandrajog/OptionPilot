import { describe, expect, it } from 'vitest';
import { defaultDashboard } from '../src/platform/configuration';
import { defaultChart } from '../src/platform/chartConfig';
import { assets } from '../src/platform/registry';
import { entityTimeframe, itemTimeframe, migrateDashboard, resetTimeframeOverrides, snapshotPrimary } from '../src/platform/workspaceState';
import { readViewport, restoreLogical, viewportKey } from '../src/platform/charts/viewport';
import { clearNamedChildren, readAssociation, writeAssociation } from '../src/platform/templateStorage';

describe('desktop refinement timeframe state', () => {
  const asset = assets[0];
  const page = asset.pages[0];
  const baseline = () => migrateDashboard(defaultDashboard(asset, page), asset, page).workspaces['1a'];

  it('inherits independently and retains explicit and older chart intervals', () => {
    const config = baseline();
    const item = config.grids.graphs.items[0];
    config.timeframes = { graphs: '4h', cards: '15m' };
    config.charts = { ['graphs:' + item.id]: defaultChart(item.definitionId, '1D') };
    expect(entityTimeframe(config, 'cards', '1h')).toBe('15m');
    expect(itemTimeframe(config, 'graphs', item, '1h')).toBe('1D');
    expect(itemTimeframe(config, 'graphs', { ...item, timeframeOverride: null }, '1h')).toBe('4h');
    expect(itemTimeframe(config, 'graphs', { ...item, timeframeOverride: '5m' }, '1h')).toBe('5m');
  });

  it('resets only the chosen entity and preserves chart settings and inherited snapshots', () => {
    const config = baseline();
    const item = config.grids.graphs.items[0];
    config.timeframes = { graphs: '4h' };
    config.charts = { ['graphs:' + item.id]: { ...defaultChart(item.definitionId, '1D'), grid: false } };
    const next = resetTimeframeOverrides(config, 'graphs');
    expect(next.charts).toBe(config.charts);
    expect(next.grids.cards).toBe(config.grids.cards);
    const snapshot = JSON.parse(JSON.stringify(snapshotPrimary(next, asset)));
    expect(itemTimeframe(snapshot, 'graphs', snapshot.grids.graphs.items[0], '1h')).toBe('4h');
  });
});

it('supersedes subordinate named layouts at the loaded boundary and preserves neighboring scopes', () => {
  localStorage.clear();
  const association = { id: 'saved', autosave: true, recent: ['saved'] };
  for (const scope of ['bitcoin/overview', 'bitcoin/overview:1a', 'bitcoin/overview:1a:graphs:price', 'bitcoin/overview:1b', 'bitcoin/spot:1a']) {
    writeAssociation(scope, association);
  }
  clearNamedChildren('bitcoin/overview:1a');
  expect(readAssociation('bitcoin/overview:1a:graphs:price')).toEqual({ id: '', autosave: false, recent: ['saved'] });
  expect(readAssociation('bitcoin/overview:1a')).toEqual(association);
  expect(readAssociation('bitcoin/overview:1b')).toEqual(association);
  clearNamedChildren('bitcoin/overview');
  expect(readAssociation('bitcoin/overview')).toEqual(association);
  expect(readAssociation('bitcoin/overview:1b').autosave).toBe(false);
  expect(readAssociation('bitcoin/spot:1a')).toEqual(association);
});

describe('per-chart viewport restoration', () => {
  const history = { first: 100, last: 200, count: 11 };
  const view = { history, logical: { from: 2, to: 5 }, timestamps: { from: 120, to: 150 }, followsLatest: false };

  it('retains historical time, fits incompatible history and carries a following zoom forward', () => {
    expect(restoreLogical(view, history)).toEqual(view.logical);
    expect(restoreLogical(view, { first: 110, last: 210, count: 11 })).toEqual({ from: 1, to: 4 });
    expect(restoreLogical(view, { first: 160, last: 260, count: 11 })).toBeUndefined();
    expect(restoreLogical({ ...view, followsLatest: true, logical: { from: 7, to: 12 } },
      { first: 100, last: 240, count: 15 })).toEqual({ from: 11, to: 16 });
  });

  it('isolates the workspace instance, dataset and period and tolerates corrupt optional storage', () => {
    const key = viewportKey('bitcoin/overview:1a:graphs:price', 'price', '1h');
    localStorage.setItem(key, JSON.stringify(view));
    expect(readViewport(key)).toEqual(view);
    expect(readViewport(viewportKey('bitcoin/overview:1b:graphs:price', 'price', '1h'))).toBeUndefined();
    expect(readViewport(viewportKey('bitcoin/overview:1a:graphs:price', 'price', '1D'))).toBeUndefined();
    localStorage.setItem(key, '{broken');
    expect(readViewport(key)).toBeUndefined();
  });

  it.each([
    { from: null, to: null, scale: 'logarithmic' },
    { from: 90000, to: 110000, scale: 'logarithmic' },
    { from: -12, to: 18, scale: 'percentage' },
    { from: 15, to: 10, scale: 'regular' },
    { from: '10', to: 15, scale: 'regular' },
    { from: -1e308, to: 1e308, scale: 'regular' },
    { from: 10, to: 15, scale: 'invalid' },
  ])('recovers the horizontal viewport without incompatible vertical bounds %j', vertical => {
    const key = viewportKey('viewport-test', 'price', '1h');
    localStorage.setItem(key, JSON.stringify({ ...view, vertical }));
    expect(readViewport(key)).toEqual(view);
  });

  it('keeps valid regular bounds for signed series', () => {
    const key = viewportKey('viewport-test', 'signed', '1h');
    const vertical = { from: -20, to: 30, scale: 'regular' };
    localStorage.setItem(key, JSON.stringify({ ...view, vertical }));
    expect(readViewport(key)).toEqual({ ...view, vertical });
  });
});
