import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { clamp, resizeRect } from './grid';
import type { GridId, Rect, ResizeEdge, Size } from './grid';
import { workspaceDiagnostics, workspaceMark } from './workspaceDiagnostics';

export type Zone = GridId | 'outer';
export interface Point { x: number; y: number }
export interface GridPreview {
  zone: Zone;
  valid: boolean;
  layers: { id: string; label: string; rect: Rect; active: boolean }[];
  commit?: () => void;
  overflow?: number;
}
export interface ActivePreview extends GridPreview {
  point: Point;
  label: string;
  edge?: ResizeEdge;
  inputTime?: number;
}

const activation = 6;
const interactive = 'button, a, input, select, textarea, label, summary, [role="button"], [contenteditable]:not([contenteditable="false"]), .op-chart, .op-resize';
const eventPoint = (event: { clientX: number; clientY: number }): Point => ({ x: event.clientX, y: event.clientY });
const inside = (bounds: DOMRect, point: Point) =>
  point.x >= bounds.left && point.x < bounds.right && point.y >= bounds.top && point.y < bounds.bottom;

export function interactiveTarget(target: EventTarget | null) {
  return target instanceof Element && !!target.closest(interactive);
}

function tracks(value: string, gap: string) {
  const sizes = value.trim().split(/\s+/).map(number => /^\d+(?:\.\d+)?px$/.test(number) ? parseFloat(number) : NaN);
  if (!sizes.length || sizes.some(size => !Number.isFinite(size))) return;
  let cursor = 0;
  const space = parseFloat(gap) || 0;
  return sizes.map(size => {
    const track = { start: cursor, end: cursor + size };
    cursor += size + space;
    return track;
  });
}

function readGrid(node: HTMLElement) {
  const style = getComputedStyle(node);
  if (style.display !== 'grid') return;
  const columns = tracks(style.gridTemplateColumns, style.columnGap);
  const rows = tracks(style.gridTemplateRows, style.rowGap);
  if (columns && rows) return { columns, rows };
}

type Axis = NonNullable<ReturnType<typeof readGrid>>['columns'];
function cell(axis: Axis, value: number) {
  const index = axis.findIndex((track, i) => i === axis.length - 1 || value < (track.end + axis[i + 1].start) / 2);
  return index < 0 ? axis.length - 1 : index;
}

function nearest(axis: Axis, edge: 'start' | 'end', value: number) {
  return axis.reduce((best, track, i) =>
    Math.abs(track[edge] - value) < Math.abs(axis[best][edge] - value) ? i : best, 0);
}

export function targetCell(node: HTMLElement | null, point: Point): Rect | undefined {
  if (!node) return;
  const bounds = node.getBoundingClientRect();
  if (!inside(bounds, point)) return;
  const geometry = readGrid(node);
  if (!geometry) return;
  return { x: cell(geometry.columns, point.x - bounds.left), y: cell(geometry.rows, point.y - bounds.top), w: 1, h: 1 };
}

export function previewPlacement(node: HTMLElement): (rect: Rect) => CSSProperties | undefined {
  const geometry = readGrid(node);
  return rect => {
    if (!geometry) return;
    const { columns, rows } = geometry;
    if (!columns[rect.x] || !rows[rect.y] || !columns[rect.x + rect.w - 1] || !rows[rect.y + rect.h - 1]) return;
    const left = columns[rect.x].start;
    const top = rows[rect.y].start;
    return { left, top, width: columns[rect.x + rect.w - 1].end - left, height: rows[rect.y + rect.h - 1].end - top };
  };
}

function createPreviewStore() {
  let current: ActivePreview | undefined;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    update(preview: ActivePreview | undefined) {
      if (current === preview) return;
      current = preview;
      listeners.forEach(listener => listener());
    },
  };
}
export type PreviewStore = ReturnType<typeof createPreviewStore>;

interface Gesture {
  grid: HTMLElement;
  owner: HTMLElement;
  label: string;
  rect: Rect;
  minimum: Size;
  edge?: ResizeEdge;
  propose: (rect: Rect) => GridPreview;
  external?: (point: Point) => GridPreview | undefined;
  flowTarget?: (point: Point) => string | undefined;
  reorder?: (target: string) => GridPreview;
  bounds: Size;
  reject: () => void;
}

export function useGridGesture() {
  const [preview] = useState(createPreviewStore);
  const cancel = useRef<(clear?: boolean) => void>(undefined);
  useEffect(() => () => cancel.current?.(false), []);

  function begin(event: ReactPointerEvent<HTMLElement>, gesture: Gesture) {
    if (event.button !== 0 || event.pointerType === 'touch' || (!gesture.edge && interactiveTarget(event.target))) return;
    const geometry = readGrid(gesture.grid);
    if (geometry && (geometry.columns.length !== gesture.bounds.w || geometry.rows.length !== gesture.bounds.h)) return;
    if (!geometry && !gesture.flowTarget && !gesture.external) return;
    if (gesture.edge && !geometry) return;
    event.stopPropagation();
    cancel.current?.();
    const capture = event.currentTarget;
    const pointerId = event.pointerId;
    const start = eventPoint(event);
    const base = gesture.grid.getBoundingClientRect();
    const { rect, edge, owner } = gesture;
    const grabbedX = geometry ? clamp(cell(geometry.columns, start.x - base.left) - rect.x, 0, rect.w - 1) : 0;
    const grabbedY = geometry ? clamp(cell(geometry.rows, start.y - base.top) - rect.y, 0, rect.h - 1) : 0;
    let active = false;
    let lastKey = '';
    let last: GridPreview | undefined;
    let changed = false;
    let frame = 0;
    let pending: ActivePreview | undefined;

    function requested(point: Point) {
      if (!edge) {
        if (!geometry) return;
        const bounds = gesture.grid.getBoundingClientRect();
        if (!inside(bounds, point)) return;
        return { ...rect,
          x: clamp(cell(geometry.columns, point.x - bounds.left) - grabbedX, 0, gesture.bounds.w - rect.w),
          y: clamp(cell(geometry.rows, point.y - bounds.top) - grabbedY, 0, gesture.bounds.h - rect.h) };
      }
      if (!geometry) return;
      const moveX = point.x - start.x;
      const moveY = point.y - start.y;
      const xEdge = edge.includes('w') ? 'start' : 'end';
      const yEdge = edge.includes('n') ? 'start' : 'end';
      const xIndex = xEdge === 'start' ? rect.x : rect.x + rect.w - 1;
      const yIndex = yEdge === 'start' ? rect.y : rect.y + rect.h - 1;
      const dx = nearest(geometry.columns, xEdge, geometry.columns[xIndex][xEdge] + moveX) - xIndex;
      const dy = nearest(geometry.rows, yEdge, geometry.rows[yIndex][yEdge] + moveY) - yIndex;
      return resizeRect(rect, edge, dx, dy, gesture.minimum, gesture.bounds);
    }

    function candidate(point: Point) {
      changed = false;
      const next = !edge && gesture.external?.(point);
      if (next) return next;
      const flow = !edge && !geometry ? gesture.flowTarget?.(point) : undefined;
      const target = requested(point);
      const key = flow ?? (target ? [target.x, target.y, target.w, target.h].join(',') : '');
      if (key !== lastKey) {
        const start = workspaceDiagnostics() ? performance.now() : undefined;
        changed = !!target || !!flow;
        lastKey = key;
        last = flow ? gesture.reorder?.(flow) : target ? gesture.propose(target) : undefined;
        if (start !== undefined && changed) performance.measure('optionpilot:geometry', { start, end: performance.now() });
      }
      return last;
    }

    function tracksChanged() {
      const next = gesture.grid.getBoundingClientRect();
      return !gesture.grid.isConnected || Math.abs(next.width - base.width) > 0.5 || Math.abs(next.height - base.height) > 0.5;
    }

    function move(pointer: PointerEvent) {
      if (pointer.pointerId !== pointerId) return;
      if (tracksChanged()) { workspaceMark('gesture-tracks-changed'); stop(); return; }
      const point = eventPoint(pointer);
      if (!active) {
        if (Math.hypot(point.x - start.x, point.y - start.y) < activation) return;
        active = true;
        capture.dataset.dragActive = '';
        try { capture.setPointerCapture?.(pointerId); } catch { /* Window listeners remain active. */ }
      }
      const next = candidate(point);
      const ownerZone = owner.dataset.windowZone as Zone;
      pending = { ...(next ?? { zone: ownerZone, valid: false, layers: [] }), label: gesture.label, point, edge,
        inputTime: changed && workspaceDiagnostics() ? pointer.timeStamp : undefined };
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; preview.update(pending); });
      pointer.preventDefault();
    }

    function suppressClick(click: MouseEvent) {
      if (!click.detail) return;
      click.preventDefault();
      click.stopImmediatePropagation();
    }

    function end(pointer: PointerEvent) {
      if (pointer.pointerId !== pointerId) return;
      if (tracksChanged()) { stop(); return; }
      const next = active ? candidate(eventPoint(pointer)) : undefined;
      stop();
      if (!active) return;
      window.addEventListener('click', suppressClick, true);
      window.setTimeout(() => window.removeEventListener('click', suppressClick, true), 0);
      if (next?.valid) next.commit?.();
      else gesture.reject();
    }

    function interrupted(pointer: PointerEvent) {
      if (pointer.pointerId === pointerId) { workspaceMark('gesture-pointer-interrupted'); stop(); }
    }

    function escape(key: KeyboardEvent) {
      if (key.key !== 'Escape') return;
      key.preventDefault();
      key.stopPropagation();
      stop();
    }

    function stop(clear = true) {
      cancel.current = undefined;
      delete capture.dataset.dragActive;
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', end, true);
      window.removeEventListener('pointercancel', interrupted, true);
      window.removeEventListener('keydown', escape, true);
      window.removeEventListener('blur', blur);
      capture.removeEventListener('lostpointercapture', interrupted);
      if (capture.hasPointerCapture?.(pointerId)) capture.releasePointerCapture(pointerId);
      if (clear) preview.update(undefined);
    }

    function blur() { stop(); }
    cancel.current = stop;
    window.addEventListener('pointermove', move, { capture: true, passive: false });
    window.addEventListener('pointerup', end, true);
    window.addEventListener('pointercancel', interrupted, true);
    window.addEventListener('keydown', escape, true);
    window.addEventListener('blur', blur);
    capture.addEventListener('lostpointercapture', interrupted);
  }

  return { begin, preview, cancel: () => cancel.current?.() };
}
