import { describe, expect, it } from 'vitest';
import { defaultDashboard } from '../src/platform/configuration';
import { assets } from '../src/platform/registry';
import { compareReadings, validTable } from '../src/platform/tableSettings';
import { focusedPlacement, innerBounds } from '../src/platform/workspaceGeometry';
import { analyticalTerminal, migrateDashboard, validDashboardState } from '../src/platform/workspaceState';

const asset = assets[0];
const page = asset.pages[0];

describe('Increment 1C layout configuration', () => {
  it('rejects focused moves that exceed canonical bounds, minimum size or existing neighbours', () => {
    const bounds = innerBounds({ w: 1, h: 1 }, 'wide');
    const occupied = [{ x: 0, y: 0, w: 1, h: 2 }];
    expect(focusedPlacement({ x: 1, y: 0, w: 2, h: 2 }, occupied, bounds)).toBe(true);
    expect(focusedPlacement({ x: 0, y: 0, w: 2, h: 2 }, occupied, bounds)).toBe(false);
    expect(focusedPlacement({ x: 2, y: 0, w: 2, h: 2 }, occupied, bounds)).toBe(false);
    expect(focusedPlacement({ x: 1, y: 0, w: 1, h: 2 }, occupied, bounds, { w: 2, h: 2 })).toBe(false);
  });

  it('validates the built-in terminal as an independent editable dashboard across all existing pages', () => {
    for (const candidate of asset.pages) {
      const terminal = analyticalTerminal(asset, candidate);
      expect(validDashboardState(terminal, asset, candidate)).toBe(true);
      expect(terminal.workspaces['1a'].grids.cards.presentation).toBe('table');
      expect(terminal.workspaces['1a'].grids.markets.presentation).toBe('table');
      terminal.workspaces['1a'].grids.cards.presentation = 'list';
      expect(analyticalTerminal(asset, candidate).workspaces['1a'].grids.cards.presentation).toBe('table');
      expect(defaultDashboard(asset, candidate).grids.markets.presentation).toBe('list');
    }
  });

  it('keeps legacy configurations readable and rejects invalid table options and graph tables', () => {
    const config = migrateDashboard(defaultDashboard(asset, page), asset, page);
    expect(validDashboardState(config, asset, page)).toBe(true);
    expect(validTable({ columns: ['unit', 'change'], density: 'compact' })).toBe(true);
    expect(validTable({ columns: ['unit', 'unit'], density: 'compact' })).toBe(false);
    expect(validTable({ columns: ['unknown'], density: 'compact' })).toBe(false);
    config.workspaces['1a'].grids.graphs.presentation = 'table';
    expect(validDashboardState(config, asset, page)).toBe(false);
  });

  it('groups raw numeric values by unit, preserves zero and puts missing values last in both directions', () => {
    const rows = [
      { name: 'Missing', unit: 'BTC', raw: null, status: 'Unavailable' },
      { name: 'Two', unit: 'BTC', raw: 2, status: 'Demo' },
      { name: 'Dollar', unit: 'USD', raw: -1, status: 'Demo' },
      { name: 'Zero', unit: 'BTC', raw: 0, status: 'Demo' },
    ];
    expect([...rows].sort((a, b) => compareReadings(a, b, 'value', false)).map(row => row.name))
      .toEqual(['Zero', 'Two', 'Dollar', 'Missing']);
    expect([...rows].sort((a, b) => compareReadings(a, b, 'value', true)).map(row => row.name))
      .toEqual(['Two', 'Zero', 'Dollar', 'Missing']);
  });
});
