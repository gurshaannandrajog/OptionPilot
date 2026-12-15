import type { TableSettings } from './tableSettings';

export const gridSize = 3;
export const fixedBounds = { w: gridSize, h: gridSize };
export const regions = ['cards', 'graphs', 'markets'] as const;
export const gridIds = [...regions, 'information'] as const;
export const presentations = ['grid', 'list', 'strip'] as const;
export const scalarPresentations = [...presentations, 'table'] as const;
export const presentationNames: Record<Presentation, string> = {
  grid: 'Grid', list: 'Vertical list', strip: 'Horizontal strip', table: 'Table',
};
export type Region = typeof regions[number];
export type GridId = typeof gridIds[number];
export type Presentation = typeof scalarPresentations[number];
export interface Size { w: number; h: number }
export interface Rect extends Size { x: number; y: number }
export interface Tile {
  id: string;
  rect: Rect;
  visible: boolean;
  chartOnly: boolean;
  informationPeriod?: '1D' | '1W';
}
export interface Grid { items: Tile[]; presentation: Presentation; table?: TableSettings; locked?: boolean }
export interface Layout {
  outer: Record<Region, Rect>;
  hidden: Region[];
  locked: boolean;
  grids: Record<GridId, Grid>;
}

export const defaultOuter: Record<Region, Rect> = {
  cards: { x: 0, y: 0, w: 2, h: 1 },
  graphs: { x: 0, y: 1, w: 2, h: 2 },
  markets: { x: 2, y: 0, w: 1, h: 3 },
};

export const unitSize: Size = { w: 1, h: 1 };
export const tileMinimum = (tile: Pick<Tile, 'chartOnly'>): Size => tile.chartOnly ? { w: 2, h: 2 } : unitSize;
export const resizeEdges = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;
export type ResizeEdge = typeof resizeEdges[number];

export function bounded(rect: Rect, bounds = fixedBounds) {
  const { x, y, w, h } = rect;
  return [x, y, w, h].every(Number.isInteger) && x >= 0 && y >= 0 && w >= 1 && h >= 1 && x + w <= bounds.w && y + h <= bounds.h;
}

export function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export const fits = (rect: Rect, occupied: readonly Rect[], bounds = fixedBounds) => bounded(rect, bounds) && occupied.every(existing => !overlaps(rect, existing));
export const sameRect = (a: Rect, b: Rect) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const meetsMinimum = (rect: Rect, minimum: Size) => rect.w >= minimum.w && rect.h >= minimum.h;
const area = ({ w, h }: Size) => w * h;
const distance = (a: Rect, b: Rect) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function resizeRect(rect: Rect, edge: ResizeEdge, dx: number, dy: number, minimum = unitSize, bounds = fixedBounds): Rect {
  const right = rect.x + rect.w;
  const bottom = rect.y + rect.h;
  const x = edge.includes('w') ? clamp(rect.x + dx, 0, right - minimum.w) : rect.x;
  const y = edge.includes('n') ? clamp(rect.y + dy, 0, bottom - minimum.h) : rect.y;
  const nextRight = edge.includes('e') ? clamp(right + dx, rect.x + minimum.w, bounds.w) : right;
  const nextBottom = edge.includes('s') ? clamp(bottom + dy, rect.y + minimum.h, bounds.h) : bottom;
  return { x, y, w: nextRight - x, h: nextBottom - y };
}

export function positions(w: number, h: number, bounds = fixedBounds): Rect[] {
  const result: Rect[] = [];
  for (let y = 0; y <= bounds.h - h; y++) {
    for (let x = 0; x <= bounds.w - w; x++) result.push({ x, y, w, h });
  }
  return result;
}

export interface GridItem { id: string; rect: Rect; minimum?: Size }

function pack(items: readonly GridItem[], fixed: Rect, compact: boolean, bounds: Size, budget: { remaining: number }) {
  const limits = items.map(item => compact ? item.minimum ?? unitSize : item.rect);
  if (area(fixed) + limits.reduce((sum, size) => sum + area(size), 0) > area(bounds)) return;
  const occupied = [fixed];
  const result: Record<string, Rect> = {};
  const candidates = items.map((item, index) => {
    const options: Rect[] = [];
    for (let h = item.rect.h; h >= limits[index].h; h--) {
      for (let w = item.rect.w; w >= limits[index].w; w--) options.push(...positions(w, h, bounds));
    }
    return options.sort((a, b) => area(b) - area(a) || distance(a, item.rect) - distance(b, item.rect));
  });

  function visit(index: number): boolean {
    const item = items[index];
    if (!item) return true;
    for (const rect of candidates[index]) {
      if (--budget.remaining < 0) return false;
      if (!fits(rect, occupied, bounds)) continue;
      occupied.push(rect);
      if (visit(index + 1)) {
        result[item.id] = rect;
        return true;
      }
      occupied.pop();
    }
    return false;
  }

  if (visit(0)) return result;
}

/** Resolve against all visible rectangles. Callers persist only a complete result. */
export function placeItem(items: readonly GridItem[], id: string, requested: Rect, operation: 'move' | 'resize', bounds = fixedBounds) {
  const source = items.find(item => item.id === id);
  if (!source || !bounded(requested, bounds) || !meetsMinimum(requested, source.minimum ?? unitSize)) return;
  const others = items.filter(item => item.id !== id);
  const collisions = others.filter(item => overlaps(item.rect, requested));
  const original = Object.fromEntries(others.map(item => [item.id, item.rect]));
  if (!collisions.length) return { ...original, [id]: requested };

  if (operation === 'move' && collisions.length === 1) {
    const target = collisions[0];
    const swapped = { ...target.rect, x: source.rect.x, y: source.rect.y };
    if (fits(swapped, [requested, ...others.filter(item => item.id !== target.id).map(item => item.rect)], bounds)) {
      return { ...original, [id]: requested, [target.id]: swapped };
    }
  }

  // Preserve bystanders first, then allow them to move if the target cannot otherwise fit.
  const byArea = [...others].sort((a, b) => area(b.rect) - area(a.rect));
  const affected = byArea.filter(item => collisions.includes(item));
  const anchored = byArea.filter(item => !collisions.includes(item));
  const preference = [...anchored, ...affected];
  const budget = { remaining: area(bounds) === 9 && bounds.w === 3 ? 12_000 : 2_000 };
  const packed = pack(preference, requested, false, bounds, budget);
  if (packed) return { ...packed, [id]: requested };

  if (operation === 'resize') {
    const compacted = pack(preference, requested, true, bounds, budget);
    if (compacted) return { ...compacted, [id]: requested };
  } else if (collisions.some(item => item.rect.w !== source.rect.w || item.rect.h !== source.rect.h)) {
    // A large destination can be covered from more than one origin. Try the
    // nearest allocation that still covers the target and keeps every size.
    const alternatives = positions(requested.w, requested.h, bounds)
      .filter(rect => !sameRect(rect, requested) && !sameRect(rect, source.rect) && collisions.some(item => overlaps(rect, item.rect)))
      .sort((a, b) => distance(a, requested) - distance(b, requested));
    for (const rect of alternatives) {
      if (budget.remaining < 0) break;
      const moved = pack(byArea, rect, false, bounds, budget);
      if (moved) return { ...moved, [id]: rect };
    }
  }
}

export function tileItems(items: readonly Tile[]): GridItem[] {
  return items.filter(item => item.visible).map(item => ({ id: item.id, rect: item.rect, minimum: tileMinimum(item) }));
}

export function applyRects(items: readonly Tile[], rects: Record<string, Rect>): Tile[] {
  return items.map(item => item.visible && rects[item.id] && !sameRect(item.rect, rects[item.id])
    ? { ...item, rect: rects[item.id] } : item);
}

export function showTile(items: readonly Tile[], id: string, target?: Rect, bounds = fixedBounds): Tile[] | undefined {
  const existing = items.find(tile => tile.id === id);
  if (existing?.visible) return [...items];
  const occupied = items.filter(tile => tile.visible).map(tile => tile.rect);
  const { w = 1, h = 1 } = existing?.rect ?? {};
  const rect = (target ? [target] : [...(existing ? [existing.rect] : []), ...positions(w, h)])
    .find(candidate => candidate.w >= w && candidate.h >= h && fits(candidate, occupied, bounds));
  if (!rect) return;
  const next = { ...existing, id, visible: true, chartOnly: existing?.chartOnly ?? false, rect };
  return existing ? items.map(tile => tile.id === id ? next : tile) : [...items, next];
}

export function convertTile(items: readonly Tile[], id: string, bounds = fixedBounds): Tile[] | undefined {
  const tile = items.find(item => item.id === id && item.visible);
  if (!tile) return;
  if (tile.chartOnly) return items.map(item => item.id === id ? {
    ...item, chartOnly: false, rect: { ...item.rect, ...unitSize },
  } : item);
  const size = { w: Math.max(2, tile.rect.w), h: Math.max(2, tile.rect.h) };
  const nearby = { ...tile.rect, ...size };
  const candidates = [nearby, ...positions(size.w, size.h, bounds).filter(rect => !sameRect(rect, nearby))];
  const visible = tileItems(items);
  for (const rect of candidates) {
    const placed = placeItem(visible, id, rect, 'resize', bounds);
    if (placed) return applyRects(items, placed).map(item => item.id === id ? { ...item, chartOnly: true } : item);
  }
}
