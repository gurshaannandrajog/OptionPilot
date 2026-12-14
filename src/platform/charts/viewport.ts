interface Range { from: number; to: number }
export interface History {
  first: number;
  last: number;
  count: number;
}
export interface ChartView {
  history: History;
  logical: Range;
  timestamps?: Range;
  followsLatest: boolean;
  vertical?: Range & { scale: 'regular' };
}

export function validViewRange(value: unknown): value is Range {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const { from, to } = value as Partial<Range>;
  return typeof from === 'number' && typeof to === 'number' && Number.isFinite(from) && Number.isFinite(to)
    && to > from && Number.isFinite(to - from);
}

export function regularVerticalRange(value: unknown): ChartView['vertical'] {
  if (validViewRange(value) && 'scale' in value && value.scale === 'regular' && Number.isFinite(1 / (value.to - value.from))) {
    return { from: value.from, to: value.to, scale: 'regular' };
  }
}

function validHistory(value: History | undefined): value is History {
  return !!value && Number.isFinite(value.first) && Number.isFinite(value.last) && value.first < value.last
    && Number.isFinite(value.last - value.first) && Number.isSafeInteger(value.count) && value.count >= 2;
}

export function restoreLogical(view: ChartView, history: History): Range | undefined {
  if (!validViewRange(view.logical) || !validHistory(view.history) || !validHistory(history)) return;
  if (history.first === view.history.first && history.last === view.history.last && history.count === view.history.count) return view.logical;
  if (view.followsLatest) {
    const shift = history.count - view.history.count;
    const shifted = { from: view.logical.from + shift, to: view.logical.to + shift };
    return validViewRange(shifted) ? shifted : undefined;
  }
  if (!validViewRange(view.timestamps) || view.timestamps.from >= history.last || view.timestamps.to <= history.first) return;
  const spacing = (history.last - history.first) / (history.count - 1);
  const from = Math.max(0, (view.timestamps.from - history.first) / spacing);
  const to = Math.min(history.count - 1, (view.timestamps.to - history.first) / spacing);
  return validViewRange({ from, to }) ? { from, to } : undefined;
}

export function viewportKey(scope: string, dataset: string, timeframe: string) {
  return 'optionpilot.platform.viewport.v1:' + [scope, dataset, timeframe].map(encodeURIComponent).join(':');
}

export function readViewport(key: string): ChartView | undefined {
  try {
    const raw = localStorage.getItem(key);
    const view = raw === null ? undefined : JSON.parse(raw) as ChartView;
    if (view && validViewRange(view.logical) && validHistory(view.history) && typeof view.followsLatest === 'boolean') {
      const { history, logical, followsLatest, timestamps } = view;
      const vertical = regularVerticalRange(view.vertical);
      return { history, logical, followsLatest, ...(validViewRange(timestamps) && { timestamps }), ...(vertical && { vertical }) };
    }
  } catch { /* A missing or damaged optional viewport can be fitted. */ }
}
