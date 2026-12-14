import { describe, expect, it } from 'vitest';
import { applyRects, bounded, convertTile, defaultOuter, fits, overlaps, placeItem, positions, resizeEdges, resizeRect, showTile, tileItems } from '../src/platform/grid';
import type { Rect, Tile } from '../src/platform/grid';
import { assets } from '../src/platform/registry';
import { defaultDashboard, validDashboard } from '../src/platform/configuration';
import { workspaceFits } from '../src/platform/useWorkspaceSpace';

function tiles(count: number) {
  return Array.from({ length: count }, (_, i): Tile => ({ id: String(i), visible: true, chartOnly: false, rect: positions(1, 1)[i] }));
}

const outer = Object.entries(defaultOuter).map(([id, rect]) => ({ id, rect }));
const valid = (rectangles: Rect[]) => rectangles.every((rect, index) => fits(rect, rectangles.slice(0, index)));

describe('workspace geometry', () => {
  it('validates contiguous rectangles and the reset layout', () => {
    expect(valid(Object.values(defaultOuter))).toBe(true);
    expect(bounded({ x: 1, y: 2, w: 2, h: 1 })).toBe(true);
    expect(bounded({ x: 1, y: 2, w: 3, h: 1 })).toBe(false);
    expect(bounded({ x: 0.5, y: 0, w: 1, h: 1 })).toBe(false);
  });

  it('swaps equal rectangles directly and preserves every bystander', () => {
    const items = tiles(9);
    const result = placeItem(tileItems(items), '0', items[8].rect, 'move')!;
    expect(result['0']).toEqual(items[8].rect);
    expect(result['8']).toEqual(items[0].rect);
    expect(result['4']).toEqual(items[4].rect);
    expect(valid(Object.values(result))).toBe(true);
    expect(showTile(items, 'new')).toBeUndefined();
  });

  it('rearranges different sizes deterministically while preserving their sizes', () => {
    const items = [
      { id: 'large', rect: { x: 0, y: 0, w: 2, h: 2 } },
      { id: 'small', rect: { x: 2, y: 2, w: 1, h: 1 } },
      { id: 'tall', rect: { x: 2, y: 0, w: 1, h: 2 } },
    ];
    const requested = { x: 1, y: 1, w: 2, h: 2 };
    const result = placeItem(items, 'large', requested, 'move')!;
    expect(result.large).toEqual(requested);
    expect(result.small).toEqual({ x: 2, y: 0, w: 1, h: 1 });
    expect(result.tall).toEqual({ x: 0, y: 0, w: 1, h: 2 });
    expect(valid(Object.values(result))).toBe(true);
    expect(placeItem(items, 'large', requested, 'move')).toEqual(result);
  });

  it('swaps outer sections with different sizes and retains all three areas', () => {
    const result = placeItem(outer, 'cards', { x: 0, y: 1, w: 2, h: 1 }, 'move')!;
    expect(result).toEqual({
      markets: defaultOuter.markets,
      graphs: { x: 0, y: 0, w: 2, h: 2 },
      cards: { x: 0, y: 2, w: 2, h: 1 },
    });
    expect(valid(Object.values(result))).toBe(true);
  });

  it('moves all eight resize edges around a fixed opposite edge', () => {
    const rect = { x: 1, y: 1, w: 1, h: 1 };
    for (const edge of resizeEdges) {
      const next = resizeRect(rect, edge, edge.includes('w') ? -1 : 1, edge.includes('n') ? -1 : 1);
      expect(next).toEqual({
        x: edge.includes('w') ? 0 : 1, y: edge.includes('n') ? 0 : 1,
        w: /[ew]/.test(edge) ? 2 : 1, h: /[ns]/.test(edge) ? 2 : 1,
      });
    }
    const original = { x: 0, y: 0, w: 3, h: 3 };
    expect(resizeRect(original, 'nw', 3, 3, { w: 2, h: 2 })).toEqual({ x: 1, y: 1, w: 2, h: 2 });
    expect(resizeRect(rect, 'ne', 9, -9)).toEqual({ x: 1, y: 0, w: 2, h: 2 });
    expect(resizeRect(original, 'se', -2, -2, { w: 2, h: 2 })).toEqual({ x: 0, y: 0, w: 2, h: 2 });
  });

  it('compacts neighbours when an outer resize needs space', () => {
    const result = placeItem(outer, 'cards', { x: 0, y: 0, w: 3, h: 1 }, 'resize')!;
    expect(result.cards).toEqual({ x: 0, y: 0, w: 3, h: 1 });
    expect(result.markets.h).toBeLessThan(3);
    expect(valid(Object.values(result))).toBe(true);
    expect(Object.keys(result).sort()).toEqual(['cards', 'graphs', 'markets']);
  });

  it('rejects out-of-bounds or impossible geometry without changing the original state', () => {
    const items = tiles(9);
    const before = structuredClone(items);
    expect(placeItem(tileItems(items), '0', { x: 3, y: 0, w: 1, h: 1 }, 'move')).toBeUndefined();
    expect(placeItem(tileItems(items), '0', { x: 0, y: 0, w: 2, h: 1 }, 'resize')).toBeUndefined();
    expect(items).toEqual(before);
    const converted = convertTile(tiles(6), '0')!;
    expect(placeItem(tileItems(converted), '0', { x: 0, y: 0, w: 1, h: 2 }, 'resize')).toBeUndefined();
  });

  it('repacks six cards around a converted chart without dropping any item', () => {
    const before = tiles(6);
    const converted = convertTile(before, '2')!;
    expect(converted.map(item => item.id)).toEqual(before.map(item => item.id));
    expect(converted[2]).toMatchObject({ chartOnly: true, rect: { w: 2, h: 2 } });
    expect(converted.some((tile, i) => converted.slice(i + 1).some(other => overlaps(tile.rect, other.rect)))).toBe(false);
    expect(convertTile(tiles(7), '2')).toBeUndefined();
    expect(convertTile(converted, '2')?.[2]).toMatchObject({ chartOnly: false, rect: { w: 1, h: 1 } });
  });

  it('compacts an enlarged ordinary metric when no size-preserving conversion fits', () => {
    const before = tiles(6);
    before[5].rect = { x: 2, y: 1, w: 1, h: 2 };
    const after = convertTile(before, '0');
    expect(after?.map(item => item.id)).toEqual(before.map(item => item.id));
    expect(after?.[5].rect.h).toBe(1);
  });

  it('preserves hidden dimensions when applying visible placements and rejects illegal stored configs', () => {
    const hidden = [{ ...tiles(1)[0], visible: false, chartOnly: true, rect: { x: 0, y: 0, w: 2, h: 2 } }];
    expect(showTile(hidden, '0', { x: 0, y: 0, w: 1, h: 1 })).toBeUndefined();
    expect(showTile(hidden, '0')?.[0].chartOnly).toBe(true);
    expect(applyRects(hidden, { '0': { x: 2, y: 2, w: 1, h: 1 } })).toEqual(hidden);
    const asset = assets[0];
    const page = asset.pages[0];
    const config = defaultDashboard(asset, page);
    expect(validDashboard(config, asset, page)).toBe(true);
    expect(validDashboard({ ...config, outer: { ...config.outer, markets: config.outer.cards } }, asset, page)).toBe(false);
    expect(validDashboard({ ...config, charts: { 'graphs:foreign': {} } }, asset, page)).toBe(false);
    expect(validDashboard(config, asset, asset.pages[1])).toBe(false);
  });

  it('checks usable workspace size independently of the outer browser dimensions', () => {
    expect(workspaceFits(789, 586, 81)).toBe(true);
    expect(workspaceFits(685, 800, 80)).toBe(false);
    expect(workspaceFits(905, 800, 80)).toBe(true);
    expect(workspaceFits(900, 465, 80)).toBe(false);
  });
});
