import { useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';

const minimumGridWidth = 700;
const minimumGridHeight = 390;

export function workspaceFits(width: number, height: number, controlsHeight: number) {
  return width >= minimumGridWidth && height - controlsHeight >= minimumGridHeight;
}

export function useWorkspaceSpace(primary: RefObject<HTMLElement | null>, header: RefObject<HTMLElement | null>, meta: RefObject<HTMLElement | null>) {
  const [fitted, setFitted] = useState(false);
  useLayoutEffect(() => {
    const viewport = primary.current?.closest<HTMLElement>('.op-workspace');
    const controls = [header.current, meta.current].filter((node): node is HTMLElement => !!node);
    const pageHeading = primary.current?.dataset.workspaceId === '1a' ? viewport?.querySelector('.op-asset-title') : null;
    if (!viewport) return;
    function measure() {
      if (!viewport) return;
      const height = viewport.clientHeight - (pageHeading?.getBoundingClientRect().height ?? 0);
      const controlsHeight = controls.reduce((total, node) => total + node.getBoundingClientRect().height, 0);
      primary.current?.style.setProperty('--op-primary-height', Math.max(0, height) + 'px');
      setFitted(workspaceFits(viewport.clientWidth, height, controlsHeight));
    }

    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    if (pageHeading) observer.observe(pageHeading);
    for (const control of controls) observer.observe(control);
    return () => observer.disconnect();
  }, [primary, header, meta]);
  return fitted;
}
