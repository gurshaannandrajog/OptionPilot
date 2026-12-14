import { useLayoutEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties, RefObject } from 'react';
import { previewPlacement } from './gridGesture';
import type { PreviewStore, Zone } from './gridGesture';
import type { GridId, Rect } from './grid';

export function GridPreviewLayer({ store, grids, destination }: {
  store: PreviewStore;
  grids: Record<Zone, RefObject<HTMLDivElement | null>>;
  destination: (zone: GridId, rect: Rect) => string | undefined;
}) {
  const preview = useSyncExternalStore(store.subscribe, store.getSnapshot);

  useLayoutEffect(() => {
    const start = preview?.inputTime;
    if (start === undefined || start < 0 || start > performance.now()) return;
    const commit = performance.mark('optionpilot:preview-commit').startTime;
    performance.measure('optionpilot:preview-dom', { start, end: commit });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      performance.measure('optionpilot:preview-frame', { start, end: performance.now() });
    }));
  }, [preview?.inputTime]);

  if (!preview) return null;
  const { zone } = preview;
  const grid = grids[zone].current;
  const position = grid && previewPlacement(grid);
  return <>
    {grid && position && preview.layers.length > 0 && createPortal(preview.layers.map(layer => {
      let style: CSSProperties | undefined = position(layer.rect);
      if (!style && zone !== 'outer') {
        const id = destination(zone, layer.rect);
        const node = Array.from(grid.children).find(child => (child as HTMLElement).dataset.windowId === id);
        if (node) {
          const target = node.getBoundingClientRect();
          const bounds = grid.getBoundingClientRect();
          style = { left: target.left - bounds.left + grid.scrollLeft, top: target.top - bounds.top + grid.scrollTop,
            width: target.width, height: target.height };
        }
      }
      return style && <div key={layer.id} className="op-window-preview" data-target={layer.active} data-valid={preview.valid} style={style} aria-hidden="true">{layer.label}</div>;
    }), grid)}
    <div className="op-gesture-ghost" data-valid={preview.valid} data-edge={preview.edge} aria-hidden="true"
      style={{ left: preview.point.x, top: preview.point.y }}>
      {preview.valid ? preview.label + (preview.overflow ? ' · ' + preview.overflow + ' to overflow' : '') : 'No placement'}
    </div>
  </>;
}
