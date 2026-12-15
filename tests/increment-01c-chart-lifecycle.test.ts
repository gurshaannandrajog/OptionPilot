import { act, createElement, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PreferencesProvider, usePreferences } from '../src/platform/PreferencesProvider';
import { ChartCanvas } from '../src/platform/charts/ChartCanvas';
import { defaultChart } from '../src/platform/chartConfig';
import { chartSync } from '../src/platform/charts/chartSync';
import type { Metric } from '../src/platform/registry';

const mockChart = vi.hoisted(() => {
  const applyOptions = vi.fn();
  const remove = vi.fn();
  const seriesStub = () => ({
    setData: vi.fn(),
    applyOptions: vi.fn(),
    createPriceLine: vi.fn(() => ({ applyOptions: vi.fn() })),
  });
  const timeScaleStub = () => ({
    fitContent: vi.fn(),
    setVisibleLogicalRange: vi.fn(),
    getVisibleLogicalRange: vi.fn(() => ({ from: 10, to: 50 })),
    getVisibleRange: vi.fn(() => ({ from: 1000, to: 2000 })),
    setVisibleRange: vi.fn(),
    subscribeVisibleTimeRangeChange: vi.fn(),
    unsubscribeVisibleTimeRangeChange: vi.fn(),
  });
  const priceScaleStub = () => ({
    setVisibleRange: vi.fn(),
    getVisibleRange: vi.fn(() => ({ from: 100, to: 200 })),
    setAutoScale: vi.fn(),
    applyOptions: vi.fn(),
    options: vi.fn(() => ({ autoScale: false })),
  });
  const paneStub = (idx: number) => ({
    paneIndex: () => idx,
    setStretchFactor: vi.fn(),
  });
  const instance = {
    applyOptions,
    remove,
    addSeries: vi.fn(() => seriesStub()),
    addPane: vi.fn(() => paneStub(1)),
    panes: vi.fn(() => [paneStub(0)]),
    timeScale: vi.fn(() => timeScaleStub()),
    priceScale: vi.fn(() => priceScaleStub()),
    subscribeCrosshairMove: vi.fn(),
    unsubscribeCrosshairMove: vi.fn(),
    clearCrosshairPosition: vi.fn(),
    setCrosshairPosition: vi.fn(),
  };
  return {
    createChart: vi.fn(() => instance),
    instance,
    applyOptions,
    remove,
  };
});

vi.mock('lightweight-charts', async () => {
  const actual = await vi.importActual<typeof import('lightweight-charts')>('lightweight-charts');
  return { ...actual, createChart: mockChart.createChart };
});

const context = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
let root: Root;
let host: HTMLDivElement;

const priceMetric: Metric = {
  id: 'price',
  title: 'Bitcoin price',
  group: 'Market',
  unit: 'USD',
  summary: 'Spot price',
};

function Harness() {
  const { mode, update } = usePreferences();
  const config = useMemo(() => defaultChart('price', '1D'), []);
  const sync = useMemo(() => chartSync(), []);
  const fitAction = useRef<(() => void) | undefined>(undefined);
  return createElement(
    'div',
    { 'data-mode': mode },
    createElement('button', {
      id: 'toggle-mode',
      onClick: () => update(prev => ({
        ...prev,
        appearance: { ...prev.appearance, mode: prev.appearance.mode === 'dark' ? 'light' : 'dark' },
      })),
    }, mode),
    createElement(ChartCanvas, {
      metric: priceMetric,
      config,
      mode: 'demo',
      compact: false,
      sync,
      syncRange: false,
      syncCrosshair: false,
      origin: 'test-origin',
      appearance: mode,
      scope: 'test-scope',
      fitAction,
    }),
  );
}

beforeEach(() => {
  context.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  mockChart.createChart.mockClear();
  mockChart.applyOptions.mockClear();
  mockChart.remove.mockClear();
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  context.IS_REACT_ACT_ENVIRONMENT = false;
});

describe('AUD-015 ChartCanvas light/dark lifecycle', () => {
  it('updates existing chart in place across light-to-dark and dark-to-light transitions without recreation', async () => {
    await act(async () => {
      root.render(createElement(PreferencesProvider, null, createElement(Harness)));
    });

    expect(mockChart.createChart).toHaveBeenCalledTimes(1);
    expect(mockChart.remove).toHaveBeenCalledTimes(0);
    const initialApplyCount = mockChart.applyOptions.mock.calls.length;

    const btn = host.querySelector<HTMLButtonElement>('#toggle-mode')!;
    // light -> dark
    await act(async () => { btn.click(); });
    expect(mockChart.createChart).toHaveBeenCalledTimes(1);
    expect(mockChart.remove).toHaveBeenCalledTimes(0);
    expect(mockChart.applyOptions.mock.calls.length).toBeGreaterThan(initialApplyCount);

    // dark -> light
    const afterDarkCount = mockChart.applyOptions.mock.calls.length;
    await act(async () => { btn.click(); });
    expect(mockChart.createChart).toHaveBeenCalledTimes(1);
    expect(mockChart.remove).toHaveBeenCalledTimes(0);
    expect(mockChart.applyOptions.mock.calls.length).toBeGreaterThan(afterDarkCount);
  });
});
