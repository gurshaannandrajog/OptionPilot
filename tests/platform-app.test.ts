import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from '../src/platform/Platform';
import { defaultChart, indicatorGraphId } from '../src/platform/chartConfig';
import { defaultDashboard } from '../src/platform/configuration';
import { browserStorage, mutateTemplate } from '../src/platform/templateStorage';
import { dashboardKey as keyForDashboard, legacyDashboardKey } from '../src/platform/workspaceState';
import { assets, assetPath, categories, categoryPath } from '../src/platform/registry';
import { keys, writeDraft, writeSaved } from '../src/storage/scenarios';
import { scenario } from './fixtures';
import { preferencesKey } from '../src/platform/userPreferences';

const context = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
let root: Root;
let host: HTMLDivElement;
const dashboardKey = keyForDashboard('bitcoin/overview');
const primary = () => host.querySelector('[data-workspace-id="1a"]')!;

function storedDashboard() {
  return JSON.parse(localStorage.getItem(dashboardKey)!).workspaces['1a'];
}

async function mount(path: string) {
  await act(async () => {
    await import('../src/platform/charts/FinancialChart');
    root.render(createElement(MemoryRouter, { initialEntries: [path] }, createElement(Platform)));
  });
}

function click(label: string, base: ParentNode = host) {
  const buttons = Array.from(base.querySelectorAll('button')).filter(node => (node.getAttribute('aria-label') ?? node.textContent?.trim()) === label);
  expect(buttons).toHaveLength(1);
  act(() => buttons[0].click());
}

async function go(path: string) {
  const link = host.querySelector<HTMLAnchorElement>('a[href="' + path + '"]');
  expect(link).not.toBeNull();
  await act(async () => link!.click());
}

beforeEach(() => {
  context.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  if (!HTMLDialogElement.prototype.showModal) {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
  }
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  context.IS_REACT_ACT_ENVIRONMENT = false;
});

describe('platform routes and preferences', () => {
  it('opens all six categories and offers Bitcoin in Crypto only', async () => {
    await mount('/');
    expect(host.querySelectorAll('.op-category-card')).toHaveLength(6);
    for (const category of categories) {
      await go(categoryPath(category.id));
      expect(host.querySelector('h1')?.textContent).toBe(category.title);
      expect(host.querySelectorAll('.op-category-card')).toHaveLength(category.id === 'crypto' ? 1 : 0);
      await go('/');
    }
    await go(categoryPath('crypto'));
    await go(assetPath(assets[0]));
    expect(host.querySelector('h1')?.textContent).toBe('Bitcoin Overview');
    await go('/assets/bitcoin/markets/etf');
    expect(host.querySelector('h1')?.textContent).toBe('ETF Flows');
  });

  it('provides a safe fallback for unknown assets or pages', async () => {
    await mount('/assets/unknown/markets/futures');
    expect(host.querySelector('h1')?.textContent).toBe('Asset page unavailable');
    expect(host.querySelector('a[href="/"]')).not.toBeNull();
  });

  it('migrates the legacy values and saves appearance and data mode in the shared record', async () => {
    localStorage.setItem('optionpilot.theme', 'dark');
    await mount('/settings');
    expect(host.querySelector('.op-shell')?.getAttribute('data-op-theme')).toBe('dark');
    const dataMode = host.querySelector<HTMLSelectElement>('#control-dataMode')!;
    act(() => {
      dataMode.value = 'empty';
      dataMode.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await go('/settings/appearance');
    const appearance = host.querySelector<HTMLSelectElement>('#control-mode')!;
    act(() => {
      appearance.value = 'light';
      appearance.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(localStorage.getItem('optionpilot.theme')).toBe('dark');
    expect(JSON.parse(localStorage.getItem(preferencesKey)!)).toMatchObject({ appearance: { mode: 'light' }, general: { dataMode: 'empty' } });
    expect(host.querySelector('.op-shell')?.getAttribute('data-op-theme')).toBe('light');
  });

  it('keeps saved calculator records and draft available across both calculator entry points', async () => {
    writeDraft(scenario);
    writeSaved([{ id: 'previous', name: 'Existing plan', createdAt: '2026-01-01', scenario }]);
    const saved = localStorage.getItem(keys.saved);
    const draft = localStorage.getItem(keys.draft);
    await mount('/strategies/options');
    expect(host.querySelector('h1')?.textContent).toBe('Options Buying');
    expect(host.querySelector('a[aria-current="page"]')?.textContent).toBe('Options Buying');
    expect(host.querySelector('.calculator-embedded')?.textContent).toContain('Existing plan');
    await go('/calculators');
    expect(host.querySelector('h1')?.textContent).toBe('Calculators');
    expect(host.querySelector('.calculator-embedded')?.textContent).toContain('Existing plan');
    expect(localStorage.getItem(keys.saved)).toBe(saved);
    expect(localStorage.getItem(keys.draft)).toBe(draft);
  });

  it('keeps visibility independent between cards and Graphs through reload', async () => {
    await mount('/assets/bitcoin');
    click('Actions for Bitcoin price', primary().querySelector('[aria-label="Graphs"]')!);
    click('Hide', host.querySelector('dialog')!);
    expect(storedDashboard().grids.graphs.items[0].visible).toBe(false);
    expect(host.querySelector('[aria-label="Graphs"] .op-tile')).toBeNull();
    expect(host.querySelector('[aria-label="Metric cards"]')?.textContent).toContain('Bitcoin price');
    act(() => root.unmount());
    root = createRoot(host);
    await mount('/assets/bitcoin');
    expect(host.querySelector('[aria-label="Graphs"] .op-tile')).toBeNull();
    click('Search graphs', primary());
    click('Add graph for Bitcoin price', host.querySelector('dialog')!);
    expect(storedDashboard().grids.graphs.items.filter((item: { visible: boolean }) => item.visible)).toHaveLength(1);
  });

  it('loads a chart template into one chart without moving a graph or changing another chart', async () => {
    mutateTemplate(browserStorage, 'chart', 'daily', { id: 'daily', directory: 'bitcoin/overview', name: 'Daily', config: defaultChart('price', '1D') });
    await mount('/assets/bitcoin');
    click('Actions for Funding rate');
    click('Add linked chart', host.querySelector('dialog')!);
    await vi.waitFor(() => expect(host.querySelectorAll('[aria-label="Graphs"] select[aria-label$="chart timeframe"]')).toHaveLength(2));
    const before = storedDashboard();
    const tile = Array.from(host.querySelectorAll('[aria-label="Graphs"] .op-tile')).find(node => node.querySelector('h3')?.textContent === 'Bitcoin price')!;
    const field = tile.querySelector<HTMLSelectElement>('select[aria-label$="chart timeframe"]')!;
    click('Chart settings for Bitcoin price', tile);
    click('Chart templates', host.querySelector('dialog[aria-label="Chart settings"]')!);
    click('Browse all layouts', host.querySelector('dialog[aria-label="Chart settings"]')!);
    const dialog = host.querySelector('dialog[aria-label="Chart templates"]')!;
    const select = dialog.querySelectorAll('select')[1];
    act(() => { select.value = 'daily'; select.dispatchEvent(new Event('change', { bubbles: true })); });
    click('Load', dialog);
    const after = storedDashboard();
    expect(after.grids).toEqual({ ...before.grids, graphs: { ...before.grids.graphs,
      items: before.grids.graphs.items.map((item: { id: string }) => item.id === 'price' ? { ...item, timeframeOverride: '1D' } : item),
    } });
    expect(after.charts['graphs:price'].timeframe).toBe('1D');
    expect(after.charts['graphs:funding']).toBeUndefined();
    expect(field.value).toBe('1D');
  });

  it('keeps keyboard placement within the item grid and persists only successful moves', async () => {
    const dashboard = defaultDashboard(assets[0], assets[0].pages[0]);
    dashboard.grids.cards = { ...dashboard.grids.cards,
      items: dashboard.grids.cards.items.map(tile => ({ ...tile, visible: tile.id === 'price' })) };
    localStorage.setItem(legacyDashboardKey('bitcoin/overview'), JSON.stringify(dashboard));
    await mount('/assets/bitcoin');
    expect(host.querySelector('[aria-label="Layout preset"]')).toBeNull();
    const price = host.querySelector('[data-window-zone=cards][data-window-id=price]')!;
    const step = (key: string) => act(() => price.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })));
    step('ArrowLeft');
    expect(localStorage.getItem(dashboardKey)).toBeNull();
    step('ArrowRight');
    expect(storedDashboard().outer).toEqual(dashboard.outer);
    expect(storedDashboard().grids.cards.items.find((item: { id: string }) => item.id === 'price').rect.x).toBe(1);
    const span = storedDashboard().grids.cards.items.find((item: { id: string }) => item.id === 'price').rect.w;
    click('Lock layout', primary());
    const locked = localStorage.getItem(dashboardKey);
    step('ArrowRight');
    expect(localStorage.getItem(dashboardKey)).toBe(locked);
    expect(price.querySelector('[data-edge]')).toBeNull();
    click('Unlock layout', primary());
    act(() => root.unmount());
    root = createRoot(host);
    await mount('/assets/bitcoin');
    expect((host.querySelector('[data-window-zone=cards][data-window-id=price]') as HTMLElement).style.gridColumn).toBe('2 / span ' + span);
  });

  it('attaches a pane and independently adds, configures and persists a standalone indicator graph', async () => {
    await mount('/assets/bitcoin');
    await vi.waitFor(() => expect(host.querySelector('[aria-label="Search indicators for Bitcoin price"]')).not.toBeNull());
    click('Search indicators for Bitcoin price');
    const dialog = host.querySelector('dialog')!;
    click('Attach pane for DMI (+DI, −DI, ADX)', dialog);
    click('Add graph for RSI', dialog);
    click('Close Indicators', dialog);
    await vi.waitFor(() => expect(host.querySelector('[aria-label="RSI chart timeframe"]')).not.toBeNull());
    const interval = host.querySelector<HTMLSelectElement>('[aria-label="RSI chart timeframe"]')!;
    act(() => { interval.value = '4h'; interval.dispatchEvent(new Event('change', { bubbles: true })); });
    const config = storedDashboard();
    expect(config.charts['graphs:price'].timeframe).toBe('1h');
    expect(config.charts['graphs:price'].indicators.some((pane: { id: string }) => pane.id === 'DMI')).toBe(true);
    expect(config.charts['graphs:' + indicatorGraphId('RSI')].timeframe).toBe('4h');
    expect(config.grids.graphs.items.map((tile: { id: string }) => tile.id)).toEqual(['price', indicatorGraphId('RSI')]);
  });
});
