import { controlLabel, useT } from './i18n';
import type { CSSProperties, ReactNode, Ref } from 'react';
import { bounded, fixedBounds, positions, resizeEdges, resizeRect, sameRect } from './grid';
import type { Rect, ResizeEdge, Size } from './grid';
import type { KeyboardEvent, PointerEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, Ellipsis, Minus, Plus, RotateCcw } from 'lucide-react';
import type { ComponentPropsWithoutRef } from 'react';
import { timeframes } from './chartConfig';
import type { Timeframe } from './workspaceState';

export const placement = ({ x, y, w, h }: Rect): CSSProperties =>
  ({ gridColumn: (x + 1) + ' / span ' + w, gridRow: (y + 1) + ' / span ' + h });

export function ResizeHandles({ start }: { start: (event: PointerEvent<HTMLElement>, edge: ResizeEdge) => void }) {
  return <>{resizeEdges.map(edge =>
    <span key={edge} aria-hidden="true" className="op-resize" data-edge={edge} onPointerDown={event => start(event, edge)} />)}</>;
}

type Direction = [number, number];
const arrows: Record<string, Direction> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

type Reposition = (next: Rect, operation: 'move' | 'resize') => void;

export function keyboardPlacement(event: KeyboardEvent, rect: Rect, minimum: Size, enabled: boolean, apply: Reposition, bounds = fixedBounds) {
  if (!enabled || event.target !== event.currentTarget || event.ctrlKey || event.metaKey || (event.altKey && !event.shiftKey)) return;
  const direction = arrows[event.key];
  if (!direction) return;
  event.preventDefault();
  const [dx, dy] = direction;
  if (event.shiftKey) {
    const edge = dx ? event.altKey ? 'w' : 'e' : event.altKey ? 'n' : 's';
    apply(resizeRect(rect, edge, dx, dy, minimum, bounds), 'resize');
  } else {
    apply({ ...rect, x: rect.x + dx, y: rect.y + dy }, 'move');
  }
}

export function PositionActions({ rect, minimum, apply, bounds = fixedBounds }: { rect: Rect; minimum: Size; apply: Reposition; bounds?: Size }) {
  const t = useT();
  const position = t('Column {column}, row {row}', { column: rect.x + 1, row: rect.y + 1 });
  const size = rect.w + ' × ' + rect.h;

  function dimensionButton(name: string, edge: 'e' | 's', delta: -1 | 1) {
    const next = resizeRect(rect, edge, edge === 'e' ? delta : 0, edge === 's' ? delta : 0, minimum, bounds);
    const Icon = delta < 0 ? Minus : Plus;
    return <ActionButton label={(delta < 0 ? 'Decrease ' : 'Increase ') + name.toLowerCase()}
      disabled={sameRect(next, rect)} onClick={() => apply(next, 'resize')}><Icon size={15} /></ActionButton>;
  }

  return <div className="op-position-actions">
    <details>
      <summary><span>{t("Position")}</span><span className="op-geometry-value">{position}</span><ChevronDown size={15} aria-hidden="true" /></summary>
      <div className="op-position-body">
        <div className="op-direction-pad" role="group" aria-label={t("Move by one cell")}>
          {([['up', ArrowUp, 0, -1], ['left', ArrowLeft, -1, 0], ['down', ArrowDown, 0, 1], ['right', ArrowRight, 1, 0]] as const)
            .map(([direction, Icon, dx, dy]) => {
              const next = { ...rect, x: rect.x + dx, y: rect.y + dy };
              return <ActionButton key={direction} label={'Move ' + direction} disabled={!bounded(next, bounds)}
                onClick={() => apply(next, 'move')}><Icon size={15} /></ActionButton>;
            })}
        </div>
        <div className="op-geometry-preview" role="img" aria-label={t('{w} × {h} grid. {position}. Size {size}.', { w: bounds.w, h: bounds.h, position, size })}
          style={{
            gridTemplateColumns: 'repeat(' + bounds.w + ', minmax(0, 1fr))',
            gridTemplateRows: 'repeat(' + bounds.h + ', minmax(0, 1fr))',
          }}>
          {positions(1, 1, bounds).map(cell => <span key={cell.y * bounds.w + cell.x} style={placement(cell)} />)}
          <span className="op-geometry-highlight" style={placement(rect)} />
        </div>
      </div>
    </details>
    <details>
      <summary><span>{t("Size")}</span><span className="op-geometry-value">{size}</span><ChevronDown size={15} aria-hidden="true" /></summary>
      <div className="op-dimension-pad">
        {([['Width', 'e', rect.w], ['Height', 's', rect.h]] as const).map(([name, edge, value]) =>
          <div className="op-dimension-row" role="group" aria-label={t(name)} key={name}>
            <span>{t(name)}</span>
            {dimensionButton(name, edge, -1)}
            <output aria-label={controlLabel(t, 'Current ' + name.toLowerCase())}>{value}</output>
            {dimensionButton(name, edge, 1)}
          </div>)}
      </div>
    </details>
  </div>;
}

export function TimeframeControl({ label, value, change, reset, follow }: {
  label: string; value: Timeframe | null; change: (value: Timeframe | null) => void; reset?: () => void; follow?: boolean;
}) {
  const t = useT();
  return <span className="op-timeframe-control">
    <select aria-label={controlLabel(t, label)} title={controlLabel(t, label)} value={value ?? ''}
      onChange={event => change((event.target.value || null) as Timeframe | null)}>
      {follow && <option value="">{t("Follow entity timeframe")}</option>}
      {timeframes.map(period => <option key={period}>{period}</option>)}
    </select>
    {reset && <ActionButton label={'Reset individual overrides for ' + label} onClick={reset}><RotateCcw size={13} /></ActionButton>}
  </span>;
}

export function EntityHeader({ title, settings, period, search, maximize, minimize, hide, ...header }: {
  title: string; settings: () => void; period?: ReactNode; search?: ReactNode; maximize: ReactNode; minimize: ReactNode; hide: ReactNode;
} & Omit<ComponentPropsWithoutRef<'header'>, 'title'>) {
  const t = useT();
  return <header {...header} className="op-entity-header op-subhead">
    <h2 title={t(title)}>{t(title)}</h2>
    <div className="op-actions">
      {period && <span className="op-header-period">{period}</span>}
      {search && <span className="op-header-search">{search}</span>}
      <span className="op-header-maximize">{maximize}</span>
      <span className="op-header-minimize">{minimize}</span>
      <span className="op-header-hide">{hide}</span>
      <ActionButton label={title + ' settings'} onClick={settings}><Ellipsis size={15} /></ActionButton>
    </div>
  </header>;
}

export function ActionButton({ label, onClick, children, pressed, disabled, expanded, focusAction, buttonRef }: {
  label: string; onClick: () => void; children: ReactNode; pressed?: boolean; disabled?: boolean; expanded?: boolean;
  focusAction?: string; buttonRef?: Ref<HTMLButtonElement>;
}) {
  const t = useT();
  const localized = controlLabel(t, label);
  return <button type="button" ref={buttonRef} title={localized} aria-label={localized} aria-pressed={pressed} disabled={disabled}
    aria-expanded={expanded} data-focus-action={focusAction} onClick={onClick}>{children}</button>;
}
