import { bounded, fits, unitSize } from './grid';
import type { Rect, Size } from './grid';

export type Subdivision = 'wide' | 'tall';
export interface ReflowItem { id: string; rect?: Rect; preferred: Rect; minimum?: Size }
export interface ReflowResult { placements: Record<string, Rect>; overflow: string[] }
interface Capability { cells: Size; surface: Size }

export function focusedPlacement(rect: Rect, occupied: readonly Rect[], bounds: Size, minimum: Size = unitSize) {
  return rect.w >= minimum.w && rect.h >= minimum.h && fits(rect, occupied, bounds);
}

export function innerBounds(outer: Size, orientation: Subdivision): Size {
  return orientation === 'wide' ? { w: 3 * outer.w, h: 2 * outer.h } : { w: 2 * outer.w, h: 3 * outer.h };
}

export function chooseSubdivision(outer: Size, space: Size, gap: Size = { w: 0, h: 0 }, previous?: Subdivision,
  capabilities: readonly Capability[] = []): Subdivision {
  const score = (orientation: Subdivision) => {
    const bounds = innerBounds(outer, orientation);
    const width = Math.max(1, (space.w - (bounds.w - 1) * gap.w) / bounds.w);
    const height = Math.max(1, (space.h - (bounds.h - 1) * gap.h) / bounds.h);
    const readable = capabilities.filter(({ cells, surface }) => cells.w <= bounds.w && cells.h <= bounds.h
      && width * cells.w + (cells.w - 1) * gap.w >= surface.w
      && height * cells.h + (cells.h - 1) * gap.h >= surface.h).length;
    return { readable, distortion: Math.abs(Math.log(width / height)) };
  };
  const wide = score('wide'), tall = score('tall');
  if (wide.readable !== tall.readable) return wide.readable > tall.readable ? 'wide' : 'tall';
  const difference = tall.distortion - wide.distortion;
  if (previous && Math.abs(difference) < 2 * Math.log(1.1)) return previous;
  return difference < -1e-9 ? 'tall' : 'wide';
}

export function projectRect(rect: Rect, before: Size, after: Size): Rect {
  const x = Math.floor(rect.x * after.w / before.w), y = Math.floor(rect.y * after.h / before.h);
  return { x, y, w: Math.ceil((rect.x + rect.w) * after.w / before.w) - x,
    h: Math.ceil((rect.y + rect.h) * after.h / before.h) - y };
}

const meetsMinimum = (rect: Rect, minimum: Size) => rect.w >= minimum.w && rect.h >= minimum.h;

export function reflow(items: readonly ReflowItem[], bounds: Size, active?: { id: string; rect: Rect }, compact = false): ReflowResult | undefined {
  const occupancy = new Uint8Array(bounds.w * bounds.h);
  const placements: Record<string, Rect> = Object.create(null);
  const overflow: string[] = [];
  let free = occupancy.length;

  function clear(rect: Rect) {
    for (let y = rect.y; y < rect.y + rect.h; y++) {
      for (let x = rect.x; x < rect.x + rect.w; x++) if (occupancy[y * bounds.w + x]) return false;
    }
    return true;
  }

  function occupy(id: string, rect: Rect) {
    for (let y = rect.y; y < rect.y + rect.h; y++) {
      occupancy.fill(1, y * bounds.w + rect.x, y * bounds.w + rect.x + rect.w);
    }
    placements[id] = rect;
    free -= rect.w * rect.h;
  }

  if (active) {
    const item = items.find(item => item.id === active.id);
    if (!item || !bounded(active.rect, bounds) || !meetsMinimum(active.rect, item.minimum ?? unitSize)) return;
    occupy(active.id, active.rect);
  }
  for (const item of items) {
    if (!placements[item.id] && item.rect && bounded(item.rect, bounds)
      && meetsMinimum(item.rect, item.minimum ?? unitSize) && clear(item.rect)) occupy(item.id, item.rect);
  }

  for (const item of items) {
    if (placements[item.id]) continue;
    const minimum = item.minimum ?? unitSize;
    const preferred = item.preferred;
    const sizes: Size[] = [];
    const requested = { w: Math.max(minimum.w, preferred.w), h: Math.max(minimum.h, preferred.h) };
    if (!compact) sizes.push(requested);
    else {
      for (let h = minimum.h; h <= Math.min(requested.h, bounds.h); h++) {
        for (let w = minimum.w; w <= Math.min(requested.w, bounds.w); w++) sizes.push({ w, h });
      }
      sizes.sort((a, b) => b.w * b.h - a.w * a.h || b.w - a.w);
    }

    for (const { w, h } of sizes) {
      if (w * h > free) continue;
      let closest: Rect | undefined;
      let distance = Infinity;
      for (let y = 0; y <= bounds.h - h; y++) {
        for (let x = 0; x <= bounds.w - w; x++) {
          const candidateDistance = Math.abs(preferred.x - x) + Math.abs(preferred.y - y);
          if (candidateDistance >= distance || !clear({ x, y, w, h })) continue;
          closest = { x, y, w, h };
          distance = candidateDistance;
        }
      }
      if (closest) { occupy(item.id, closest); break; }
    }
    if (!placements[item.id]) overflow.push(item.id);
  }
  return { placements, overflow };
}
