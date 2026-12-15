import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from '../src/platform/Platform';
import { arrangeItems, dashboardKey, legacyDashboardKey, migrateDashboard } from '../src/platform/workspaceState';
import { assets } from '../src/platform/registry';
import { defaultDashboard, validChart } from '../src/platform/configuration';
import { defaultChart } from '../src/platform/chartConfig';
import { browserStorage, listTemplates, mutateTemplate, readAssociation, writeAssociation } from '../src/platform/templateStorage';
import { validPrimary } from '../src/platform/workspaceState';

const scope = 'bitcoin/overview';
const asset = assets[0], page = asset.pages[0];
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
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
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

async function mount() {
  await act(async () => {
    await import('../src/platform/charts/FinancialChart');
    root.render(createElement(MemoryRouter, { initialEntries: ['/assets/bitcoin'] }, createElement(Platform)));
  });
}
function click(base: ParentNode, label: string) {
  const button = Array.from(base.querySelectorAll('button')).find(node => (node.getAttribute('aria-label') ?? node.textContent?.trim()) === label);
  expect(button, label).toBeDefined();
  act(() => button!.click());
}
const workspace = (id: string) => host.querySelector<HTMLElement>('[data-workspace-id="' + id + '"]')!;
const stored = () => JSON.parse(localStorage.getItem(dashboardKey(scope))!);
const dialog = () => host.querySelector('dialog[open]')!;

describe('dynamic workspace composition', () => {
  it('shows independent geometry disclosures and reflects edits to their shared rectangle', async () => {
    await mount();
    const second = workspace('1b');
    click(second, 'Metric cards settings');
    const [position, size] = Array.from(dialog().querySelectorAll<HTMLDetailsElement>('.op-position-actions details'));
    expect(position.open).toBe(false);
    expect(size.open).toBe(false);
    expect(position.querySelector('summary')?.textContent).toContain('Column 1, row 1');
    expect(size.querySelector('summary')?.textContent).toContain('2 × 1');
    act(() => { position.open = true; });
    expect(size.open).toBe(false);
    const preview = position.querySelector('[role="img"]')!;
    expect(preview.getAttribute('aria-label')).toContain('3 × 3');
    expect(position.querySelector<HTMLButtonElement>('[aria-label="Move left"]')?.disabled).toBe(true);
    act(() => { size.open = true; });
    expect(position.open).toBe(true);
    click(size, 'Decrease width');
    click(position, 'Move right');
    expect(stored().workspaces['1b'].outer.cards).toEqual({ x: 1, y: 0, w: 1, h: 1 });
    expect(preview.getAttribute('aria-label')).toContain('Column 2, row 1');
    expect(preview.getAttribute('aria-label')).toContain('1 × 1');
    expect(size.querySelector<HTMLButtonElement>('[aria-label="Decrease width"]')?.disabled).toBe(true);
    click(dialog(), 'Close Metric cards settings');
    click(second, 'Lock layout');
    click(second, 'Metric cards settings');
    expect(dialog().querySelector('.op-position-actions')).toBeNull();
    expect(dialog().querySelector('.op-geometry-feedback')?.textContent).toBe('');
  });

  it('labels dashboard and workspace layout scopes alongside their active names', async () => {
    const baseline = migrateDashboard(defaultDashboard(asset, page), asset, page);
    mutateTemplate(browserStorage, 'dashboard-v2', 'dash', { id: 'dash', name: 'Market review', directory: scope, config: baseline });
    mutateTemplate(browserStorage, 'workspace', 'ws', { id: 'ws', name: 'Research desk', directory: scope, config: baseline.workspaces['1b'] });
    writeAssociation(scope, { id: 'dash', autosave: false, recent: ['dash'] });
    writeAssociation(scope + ':1b', { id: 'ws', autosave: false, recent: ['ws'] });
    await mount();
    const dashboard = host.querySelector('button[aria-label="Dashboard templates"]')!;
    const saver = workspace('1b').querySelector('button[aria-label="Workspace templates"]')!;
    expect(dashboard.textContent).toContain('Dashboard');
    expect(dashboard.textContent).toContain('Market review');
    expect(dashboard.getAttribute('title')).toContain('asset page');
    expect(saver.textContent).toContain('Workspace');
    expect(saver.textContent).toContain('Research desk');
    expect(saver.getAttribute('title')).toContain('this workspace');
  });

  it('gives 1A and empty 1B independent configuration and renders Workspace 2 once', async () => {
    await mount();
    expect(workspace('1a')?.textContent).toContain('Workspace 1A');
    expect(workspace('1b')?.textContent).toContain('Workspace 1B');
    expect(workspace('1b').querySelectorAll('.op-tile')).toHaveLength(0);
    expect(host.querySelectorAll('.op-information')).toHaveLength(1);
    click(workspace('1b'), 'Lock layout');
    expect(stored().workspaces['1a'].locked).toBe(false);
    expect(stored().workspaces['1b'].locked).toBe(true);
  });

  it('keeps same-tick chart, presentation, geometry, visibility and lock changes', async () => {
    await mount();
    const first = workspace('1a');
    const other = workspace('1b');
    const graphChart = first.querySelector('[data-window-zone="graphs"][data-window-id="price"]')!;
    const change = (field: HTMLSelectElement, value: string) => {
      field.value = value;
      field.dispatchEvent(new Event('change', { bubbles: true }));
    };
    await vi.waitFor(() => expect(graphChart.querySelector('select[aria-label$="chart timeframe"]')).not.toBeNull());
    click(first, 'Graphs settings');
    const settings = dialog();
    const field = (label: string) => settings.querySelector<HTMLSelectElement>('select[aria-label="' + label + '"]')!;
    const button = (base: ParentNode, label: string) => base.querySelector<HTMLButtonElement>('button[aria-label="' + label + '"]')!;
    const oldGeometry = stored()?.workspaces?.['1a']?.outer.graphs;
    act(() => {
      change(graphChart.querySelector('select[aria-label$="chart type"]')!, 'area');
      change(graphChart.querySelector('select[aria-label$="chart timeframe"]')!, '1D');
      change(field('Graphs timeframe'), '4h');
      change(settings.querySelector('.op-presentation select')!, 'strip');
      button(settings, 'Decrease width').click();
      button(settings, 'Decrease height').click();
      button(first, 'Hide markets').click();
      button(first, 'Lock layout').click();
      button(other, 'Lock layout').click();
    });
    const primary = stored().workspaces['1a'];
    expect(primary.charts['graphs:price']).toMatchObject({ type: 'area', timeframe: '1D' });
    expect(primary.timeframes.graphs).toBe('4h');
    expect(primary.grids.graphs.presentation).toBe('strip');
    expect(primary.outer.graphs).toMatchObject({ w: (oldGeometry?.w ?? 2) - 1, h: (oldGeometry?.h ?? 2) - 1 });
    expect(primary.hidden).toContain('markets');
    expect(primary.locked).toBe(true);
    expect(stored().workspaces['1b']).toEqual({ ...migrateDashboard(defaultDashboard(asset, page), asset, page).workspaces['1b'], locked: true });
  });

  it('keeps stacked outer keyboard actions from changing saved positions', async () => {
    const baseline = migrateDashboard(defaultDashboard(asset, page), asset, page);
    localStorage.setItem(dashboardKey(scope), JSON.stringify(baseline));
    await mount();
    const second = workspace('1b');
    expect(second.dataset.fitted).toBe('false');
    const header = second.querySelector('[aria-label="Metric cards"] .op-subhead')!;
    act(() => header.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true })));
    expect(stored().workspaces['1b'].outer).toEqual(baseline.workspaces['1b'].outer);
    act(() => header.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true })));
    expect(dialog().getAttribute('aria-label')).toBe('Metric cards settings');
  });

  it.each(['list', 'strip'])('places catalogue, duplicate and linked graphs on return from %s', async presentation => {
    const baseline = migrateDashboard(defaultDashboard(asset, page), asset, page);
    baseline.workspaces['1a'].grids.graphs.items[0].rect = { x: 0, y: 0, w: 1, h: 1 };
    baseline.workspaces['1a'].grids.graphs.items[0].preferred = { x: 0, y: 0, w: 1, h: 1 };
    localStorage.setItem(dashboardKey(scope), JSON.stringify(baseline));
    await mount();
    const first = workspace('1a');
    const graph = first.querySelector('[data-window-zone="graphs"][data-window-id="price"]')!;
    function present(value: string) {
      click(first, 'Graphs settings');
      const field = dialog().querySelector<HTMLSelectElement>('.op-presentation select')!;
      act(() => { field.value = value; field.dispatchEvent(new Event('change', { bubbles: true })); });
      click(dialog(), 'Close Graphs settings');
    }
    present(presentation);
    click(first, 'Search graphs');
    click(dialog(), 'Add graph for Bitcoin price');
    click(dialog(), 'Close Graphs');
    click(graph, 'Actions for Bitcoin price');
    click(dialog(), 'Duplicate graph');
    const card = first.querySelector('[data-window-zone="cards"][data-window-id="price"]')!;
    click(card, 'Actions for Bitcoin price');
    click(dialog(), 'Add linked chart');
    const before = stored().workspaces['1a'].grids.graphs.items;
    expect(before).toHaveLength(4);
    expect(before.slice(1).every((item: { overflow: boolean }) => item.overflow)).toBe(true);
    present('grid');
    const after = stored().workspaces['1a'].grids.graphs.items;
    expect(after.map((item: { id: string }) => item.id)).toEqual(before.map((item: { id: string }) => item.id));
    expect(after[0].rect).toEqual(before[0].rect);
    expect(after.every((item: { overflow: boolean }) => !item.overflow)).toBe(true);
    expect(first.querySelectorAll('[data-window-zone="graphs"]')).toHaveLength(4);
  });

  it.each(['list', 'strip'])('retains genuine overflow, saved settings and configured order from %s', async presentation => {
    const baseline = migrateDashboard(defaultDashboard(asset, page), asset, page);
    const primary = baseline.workspaces['1a'];
    const graph = primary.grids.graphs.items[0];
    primary.grids.graphs.items = [{ ...graph, id: 'retained', overflow: true,
      preferred: { x: 0, y: 0, w: 1, h: 1 }, timeframeOverride: '4h' }, graph];
    primary.grids.graphs.presentation = presentation as 'list' | 'strip';
    primary.charts['graphs:retained'] = { ...defaultChart('price', '4h'), type: 'area' };
    localStorage.setItem(dashboardKey(scope), JSON.stringify(baseline));
    await mount();
    const first = workspace('1a');
    click(first, 'Graphs settings');
    const field = dialog().querySelector<HTMLSelectElement>('.op-presentation select')!;
    act(() => { field.value = 'grid'; field.dispatchEvent(new Event('change', { bubbles: true })); });
    const actual = stored().workspaces['1a'];
    expect(actual.grids.graphs.items).toEqual(primary.grids.graphs.items);
    expect(actual.charts).toEqual(primary.charts);
    expect(first.querySelector('.op-overflow-link')?.textContent).toContain('1 in overflow');
  });

  it('fits retained graphs into remaining cells without moving already placed graphs', () => {
    const baseline = migrateDashboard(defaultDashboard(asset, page), asset, page);
    const graph = baseline.workspaces['1a'].grids.graphs.items[0];
    const placed = { ...graph, rect: { x: 2, y: 0, w: 1, h: 2 }, preferred: { x: 2, y: 0, w: 1, h: 2 } };
    const retained = Array.from({ length: 4 }, (_, index) => ({ ...graph, id: 'retained-' + index, overflow: true,
      preferred: { x: 0, y: 0, w: index === 0 ? 2 : 1, h: index === 0 ? 2 : 1 } }));
    const restored = arrangeItems([placed, ...retained], { w: 3, h: 2 }, undefined, 'restore')!;
    expect(restored[0]).toEqual(placed);
    expect(restored.slice(1).map(item => item.preferred)).toEqual(retained.map(item => item.preferred));
    expect(restored.every(item => !item.overflow)).toBe(true);
  });

  it('saves the effective chart interval, preserves follow on reset and loads a named interval explicitly', async () => {
    const baseline = migrateDashboard(defaultDashboard(asset, page), asset, page);
    const first = baseline.workspaces['1a'];
    first.timeframes = { graphs: '4h' };
    localStorage.setItem(dashboardKey(scope), JSON.stringify(baseline));
    await mount();
    const graph = () => workspace('1a').querySelector('[data-window-zone="graphs"][data-window-id="price"]')!;
    const interval = () => graph().querySelector<HTMLSelectElement>('select[aria-label="Bitcoin price chart timeframe"]')!;
    const change = (field: HTMLSelectElement, value: string) => act(() => {
      field.value = value; field.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const settings = () => {
      click(graph(), 'Chart settings for Bitcoin price');
      return host.querySelector('dialog[aria-label="Chart settings"]')!;
    };
    const templates = () => host.querySelector('dialog[aria-label="Chart templates"]')!;
    const browse = (base: ParentNode) => { click(base, 'Chart templates'); click(base, 'Browse all layouts'); };
    const graphConfig = () => stored().workspaces['1a'].grids.graphs.items[0];
    expect(interval().value).toBe('4h');
    expect(stored().workspaces['1a'].charts['graphs:price']).toBeUndefined();
    const chartSettings = settings();
    click(chartSettings, 'Save chart templates');
    const name = templates().querySelector('input[maxlength="60"]')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(name, 'Inherited four hours');
      name.dispatchEvent(new Event('input', { bubbles: true }));
    });
    click(templates(), 'Save as');
    expect(listTemplates(browserStorage, 'chart', scope, validChart).templates[0].config.timeframe).toBe('4h');
    click(templates(), 'Reset current');
    expect(graphConfig().timeframeOverride).toBeNull();
    click(templates(), 'Close Chart templates');
    click(chartSettings, 'Close Chart settings');
    change(workspace('1a').querySelector('select[aria-label="Graphs timeframe"]')!, '1D');
    expect(interval().value).toBe('1D');

    act(() => root.unmount());
    root = createRoot(host);
    await mount();
    expect(interval().value).toBe('1D');
    browse(settings());
    change(templates().querySelectorAll('select')[1], templates().querySelectorAll('select')[1].options[1].value);
    click(templates(), 'Load');
    expect(graphConfig().timeframeOverride).toBe('4h');
    expect(interval().value).toBe('4h');
    click(templates(), 'Reset current');
    expect(graphConfig().timeframeOverride).toBe('4h');
    click(templates(), 'Close Chart templates');
    click(host.querySelector('dialog[aria-label="Chart settings"]')!, 'Close Chart settings');
    change(workspace('1a').querySelector('select[aria-label="Graphs timeframe"]')!, '1W');
    expect(interval().value).toBe('4h');
    expect(stored().workspaces['1b']).toEqual(baseline.workspaces['1b']);
  });

  it('migrates a saved page without overwriting the original and exposes repeat graphs', async () => {
    const raw = JSON.stringify(defaultDashboard(asset, page));
    localStorage.setItem(legacyDashboardKey(scope), raw);
    await mount();
    click(workspace('1a'), 'Search graphs');
    click(dialog(), 'Add graph for Bitcoin price');
    const items = stored().workspaces['1a'].grids.graphs.items;
    expect(items.filter((item: { definitionId: string }) => item.definitionId === 'price')).toHaveLength(2);
    expect(items[0].id).not.toEqual(items[1].id);
    expect(localStorage.getItem(legacyDashboardKey(scope))).toBe(raw);
    click(dialog(), 'Close Graphs');
    const selector = '[data-window-zone="graphs"][data-window-id="' + items[1].id + '"] select[aria-label$="chart timeframe"]';
    await vi.waitFor(() => expect(workspace('1a').querySelector(selector)).not.toBeNull());
    const field = workspace('1a').querySelector<HTMLSelectElement>(selector)!;
    act(() => { field.value = '4h'; field.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(stored().workspaces['1a'].charts['graphs:' + items[1].id].timeframe).toBe('4h');
    expect(stored().workspaces['1a'].charts['graphs:price']).toBeUndefined();
    expect(stored().workspaces['1b'].charts).toEqual({});
  });

  it('does not overwrite an unreadable v2 record during normal editing', async () => {
    localStorage.setItem(dashboardKey(scope), '{broken');
    await mount();
    click(workspace('1b'), 'Lock layout');
    expect(localStorage.getItem(dashboardKey(scope))).toBe('{broken');
    expect(host.textContent).toContain('session');
  });

  it('maximizes the canonical grid, exposes editing and restores both minimized and normal geometry', async () => {
    const normal = migrateDashboard(defaultDashboard(asset, page), asset, page);
    localStorage.setItem(dashboardKey(scope), JSON.stringify(normal));
    await mount();
    const normalGrid = workspace('1a').querySelector<HTMLElement>('[aria-label="Graphs"] .op-inner')!;
    click(workspace('1a'), 'Minimize markets');
    click(workspace('1a'), 'Maximize graphs');
    const grid = workspace('1a').querySelector('[aria-label="Graphs"] .op-inner') as HTMLElement;
    expect(grid.dataset.columns).toBe(normalGrid.dataset.columns);
    expect(grid.dataset.rows).toBe(normalGrid.dataset.rows);
    expect(stored()).toEqual(normal);
    expect(workspace('1a').querySelectorAll('[data-edge]').length).toBeGreaterThan(0);
    click(workspace('1a'), 'Lock layout');
    expect(workspace('1a').querySelectorAll('[data-edge]')).toHaveLength(0);
    click(workspace('1a'), 'Unlock layout');
    expect(workspace('1b').querySelectorAll('.op-region')).toHaveLength(3);
    await vi.waitFor(() => expect(grid.querySelector('[aria-label="Bitcoin price chart timeframe"]')).not.toBeNull());
    const select = grid.querySelector<HTMLSelectElement>('[aria-label="Bitcoin price chart timeframe"]')!;
    act(() => { select.value = '4h'; select.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(stored().workspaces['1a'].charts['graphs:price'].timeframe).toBe('4h');
    expect(stored().workspaces['1a'].outer).toEqual(normal.workspaces['1a'].outer);
    click(workspace('1a'), 'Restore markets');
    expect(workspace('1a').querySelectorAll('.op-region')).toHaveLength(3);
    click(workspace('1a'), 'Maximize graphs');
    act(() => root.unmount());
    root = createRoot(host);
    await mount();
    expect(workspace('1a').querySelectorAll('.op-region')).toHaveLength(3);
    expect(stored().workspaces['1a'].outer).toEqual(normal.workspaces['1a'].outer);
  });

  it('retains displaced items during resize, restores them, and keeps status after suppressing explanations', async () => {
    const config = migrateDashboard(defaultDashboard(asset, page), asset, page);
    const cards = config.workspaces['1a'].grids.cards;
    cards.subdivision = 'wide';
    cards.items = page.metrics.slice(0, 12).map((id, index) => {
      const rect = { x: index % 6, y: Math.floor(index / 6), w: 1, h: 1 };
      return { id, definitionId: id, rect, preferred: rect, visible: true, overflow: false, chartOnly: false };
    });
    localStorage.setItem(dashboardKey(scope), JSON.stringify(config));
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(700);
    try { await mount(); }
    finally { width.mockRestore(); height.mockRestore(); }
    const box = () => workspace('1a').querySelector('[aria-label="Metric cards"] .op-subhead')!;
    const resize = (key: string) => act(() => box().dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: true, bubbles: true })));
    resize('ArrowLeft');
    expect(stored().workspaces['1a'].grids.cards.items).toHaveLength(12);
    expect(dialog().getAttribute('aria-label')).toBe('Items retained in overflow');
    click(dialog(), 'Do not show again');
    expect(localStorage.getItem('optionpilot.platform.resize-overflow-notice.v1')).toBe('hidden');
    expect(workspace('1a').textContent).toContain('6 in overflow');
    resize('ArrowRight');
    expect(stored().workspaces['1a'].grids.cards.items.filter((item: { overflow: boolean }) => item.overflow)).toHaveLength(0);
    resize('ArrowLeft');
    expect(host.querySelector('dialog[open]')).toBeNull();
    expect(workspace('1a').textContent).toContain('6 in overflow');
  });

  it('loads a compatible cross-page workspace snapshot atomically and keeps other scopes', async () => {
    const normal = migrateDashboard(defaultDashboard(asset, page), asset, page);
    localStorage.setItem(dashboardKey(scope), JSON.stringify(normal));
    const incoming = { ...normal.workspaces['1a'], locked: true };
    const foreign = 'bitcoin/spot';
    mutateTemplate(browserStorage, 'workspace', 'compatible', { id: 'compatible', name: 'Compatible', directory: foreign, config: incoming });
    mutateTemplate(browserStorage, 'workspace', 'incompatible', { id: 'incompatible', name: 'Invalid', directory: foreign, config: {
      ...incoming, outer: { ...incoming.outer, cards: incoming.outer.graphs },
    } });
    await mount();
    click(workspace('1b'), 'Workspace templates');
    click(workspace('1b'), 'Browse all layouts');
    function select(index: number, value: string) {
      const field = dialog().querySelectorAll('select')[index];
      act(() => { field.value = value; field.dispatchEvent(new Event('change', { bubbles: true })); });
    }
    select(0, foreign);
    expect(dialog().querySelector('option[value="incompatible"]')).toBeNull();
    select(1, 'compatible');
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new Error('quota'); });
    try {
      click(dialog(), 'Load');
      expect(stored()).toEqual(normal);
      expect(dialog().textContent).toContain('could not be applied');
    } finally { write.mockRestore(); }
    click(dialog(), 'Load');
    expect(stored().workspaces['1b']).toEqual(incoming);
    expect(stored().workspaces['1a']).toEqual(normal.workspaces['1a']);
    expect(stored().information).toEqual(normal.information);
  });

  it('projects and restores an individual information panel and persists its independent visibility', async () => {
    await mount();
    const information = host.querySelector('.op-information')!;
    const panel = () => information.querySelector<HTMLElement>('[data-window-id="panel-0"]')!;
    const title = panel().getAttribute('aria-label')!;
    const original = panel().style.gridColumn;
    click(panel(), 'Maximize ' + title);
    expect(information.querySelectorAll('.op-tile')).toHaveLength(1);
    expect(panel().style.gridColumn).toBe('1 / span 3');
    expect(workspace('1a').querySelectorAll('.op-region')).toHaveLength(3);
    expect(workspace('1b').querySelectorAll('.op-region')).toHaveLength(3);
    click(panel(), 'Minimize ' + title);
    expect(panel()).toBeNull();
    click(information, 'Restore ' + title);
    expect(panel().style.gridColumn).toBe(original);
    click(panel(), 'Hide ' + title);
    expect(stored().information.items[0].visible).toBe(false);
    act(() => root.unmount());
    root = createRoot(host);
    await mount();
    expect(host.querySelector('.op-information [data-window-id="panel-0"]')).toBeNull();
    click(host.querySelector('.op-information')!, 'Search information panels');
    click(dialog(), 'Show ' + title);
    expect(stored().information.items[0].visible).toBe(true);
    click(dialog(), 'Close Information panels');
    const restored = host.querySelector('.op-information [data-window-id="panel-0"]')!;
    click(restored, 'Maximize ' + title);
    click(restored, title + ' settings');
    click(dialog(), 'Remove');
    expect(host.querySelectorAll('.op-information .op-tile').length).toBeGreaterThan(1);
  });

  it('offers Save, Discard and Cancel for a dirty named layout and scopes opt-in autosave', async () => {
    const original = migrateDashboard(defaultDashboard(asset, page), asset, page);
    localStorage.setItem(dashboardKey(scope), JSON.stringify(original));
    const baseline = original.workspaces['1b'];
    for (const id of ['First', 'Second']) mutateTemplate(browserStorage, 'workspace', id, { id, name: id, directory: scope, config: baseline });
    writeAssociation(scope + ':1b', { id: 'First', autosave: false, recent: ['First'] });
    await mount();
    const saved = (id: string) => listTemplates(browserStorage, 'workspace', scope, (value): value is typeof baseline => validPrimary(value, asset, page))
      .templates.find(item => item.id === id)!.config;
    const wb = workspace('1b');
    click(wb, 'Lock layout');
    expect(wb.querySelector('[aria-label="Unsaved changes"]')).not.toBeNull();
    expect(saved('First').locked).toBe(false);
    click(wb, 'Workspace templates');
    click(wb, 'Browse all layouts');
    const field = dialog().querySelectorAll('select')[1];
    act(() => { field.value = 'Second'; field.dispatchEvent(new Event('change', { bubbles: true })); });
    const confirmation = () => host.querySelector('dialog[aria-label="Save changes to the named layout?"]')!;
    click(dialog(), 'Load');
    click(confirmation(), 'Cancel');
    expect(stored().workspaces['1b'].locked).toBe(true);
    click(dialog(), 'Load');
    click(confirmation(), 'Save and switch');
    expect(saved('First').locked).toBe(true);
    expect(stored().workspaces['1b'].locked).toBe(false);
    click(dialog(), 'Close Workspace templates');
    click(wb, 'Lock layout');
    click(wb, 'Workspace templates');
    click(wb, 'First');
    click(confirmation(), 'Discard and switch');
    expect(saved('Second').locked).toBe(false);
    expect(readAssociation(scope + ':1b').id).toBe('First');
    expect(readAssociation(scope + ':1a').id).toBe('');
    click(wb, 'Workspace templates');
    act(() => wb.querySelector<HTMLInputElement>('.op-layout-menu input')!.click());
    click(wb, 'Unlock layout');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 300)); });
    expect(saved('First').locked).toBe(false);
    expect(saved('Second')).toEqual(baseline);
  });
});
