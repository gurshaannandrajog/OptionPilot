import { describe, expect, it } from 'vitest';
import { bounded, overlaps, placeItem, positions, resizeRect } from '../src/platform/grid';
import { innerBounds, chooseSubdivision, projectRect, reflow } from '../src/platform/workspaceGeometry';

describe('dynamic workspace geometry', () => {
  it('derives six cells per tile for every rectangle in both orientations', () => {
    const capacities = new Set<number>();
    for (let w = 1; w <= 3; w++) for (let h = 1; h <= 3; h++) {
      expect(innerBounds({ w, h }, 'wide')).toEqual({ w: 3 * w, h: 2 * h });
      expect(innerBounds({ w, h }, 'tall')).toEqual({ w: 2 * w, h: 3 * h });
      capacities.add(6 * w * h);
    }
    expect([...capacities].sort((a, b) => a - b)).toEqual([6, 12, 18, 24, 36, 54]);
  });

  it('honours explicit bounds for validation, placement and resize', () => {
    const bounds = { w: 9, h: 6 }, rect = { x: 7, y: 4, w: 1, h: 1 };
    expect(bounded(rect, bounds)).toBe(true);
    expect(bounded(rect)).toBe(false);
    expect(bounded({ ...rect, x: 0.5 }, bounds)).toBe(false);
    expect(positions(1, 1, bounds)).toHaveLength(54);
    expect(resizeRect(rect, 'se', 20, 20, { w: 1, h: 1 }, bounds)).toEqual({ ...rect, w: 2, h: 2 });
    expect(placeItem([{ id: 'a', rect }], 'a', { ...rect, x: 8 }, 'move', bounds)?.a.x).toBe(8);
  });

  it('chooses from the measured area, retaining its orientation in the deadband', () => {
    const tile = { w: 1, h: 1 };
    const size = { w: 200, h: 200 };
    expect(chooseSubdivision(tile, size, { w: 0, h: 0 }, 'tall')).toBe('tall');
    expect(chooseSubdivision(tile, { w: 260, h: 200 })).toBe('wide');
    expect(chooseSubdivision(tile, { w: 160, h: 200 })).toBe('tall');
    expect(chooseSubdivision(tile, size, { w: 26, h: 0 }, 'wide')).toBe('tall');
    expect(chooseSubdivision(tile, { w: 260, h: 200 }, { w: 0, h: 0 }, 'wide',
      [{ cells: { w: 2, h: 2 }, surface: { w: 240, h: 120 } }])).toBe('tall');
  });

  it('retains displaced items and restores them in configured order without moving valid bystanders', () => {
    const rows = [
      { id: 'active', rect: { x: 0, y: 0, w: 1, h: 1 }, preferred: { x: 0, y: 0, w: 1, h: 1 } },
      { id: 'retain', rect: { x: 1, y: 0, w: 1, h: 1 }, preferred: { x: 1, y: 0, w: 1, h: 1 } },
      { id: 'bystander', rect: { x: 2, y: 0, w: 1, h: 1 }, preferred: { x: 2, y: 0, w: 1, h: 1 } },
    ];
    const requested = { id: 'active', rect: { x: 0, y: 0, w: 2, h: 1 } };
    const shrunk = reflow(rows, { w: 3, h: 1 }, requested, true);
    expect(shrunk?.overflow).toEqual(['retain']);
    expect(shrunk?.placements.bystander).toEqual(rows[2].rect);
    expect(reflow(rows, { w: 3, h: 1 }, { ...requested, rect: { ...requested.rect, w: 4 } })).toBeUndefined();
    const raised = reflow(rows.map(item => ({ ...item, rect: shrunk!.placements[item.id] })), { w: 4, h: 1 });
    expect(raised?.overflow).toEqual([]);
    expect(raised?.placements.retain.x).toBe(3);
    expect(raised?.placements.bystander).toEqual(rows[2].rect);
  });

  it('keeps legacy full spans and rejects a resize below the capability floor', () => {
    expect(projectRect({ x: 0, y: 0, w: 3, h: 3 }, { w: 3, h: 3 }, { w: 6, h: 4 })).toEqual({ x: 0, y: 0, w: 6, h: 4 });
    const preferred = { x: 0, y: 0, w: 2, h: 2 };
    expect(reflow([{ id: 'chart', preferred, minimum: preferred }], { w: 6, h: 4 }, { id: 'chart', rect: { ...preferred, w: 1 } })).toBeUndefined();
  });

  it('conserves IDs, remains deterministic and never overlaps across seeded cases', () => {
    let seed = 0x0f710001;
    const rand = (max: number) => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % max);
    for (let run = 0; run < 250; run++) {
      const bounds = innerBounds({ w: 1 + rand(3), h: 1 + rand(3) }, rand(2) ? 'wide' : 'tall');
      const rows = Array.from({ length: rand(55) }, (_, i) => ({
        id: String(i),
        preferred: { x: rand(bounds.w), y: rand(bounds.h), w: 1 + rand(3), h: 1 + rand(3) },
      }));
      const before = structuredClone(rows);
      const result = reflow(rows, bounds, undefined, true)!;
      const placed = Object.values(result.placements);
      expect(result).toEqual(reflow(rows, bounds, undefined, true));
      expect(rows).toEqual(before);
      expect(placed.every((rect, i) => bounded(rect, bounds) && placed.slice(0, i).every(prior => !overlaps(rect, prior)))).toBe(true);
      expect(new Set([...Object.keys(result.placements), ...result.overflow]).size).toBe(rows.length);
    }
  });
});
