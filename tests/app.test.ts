import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { exportScenario, readDraft, readDraftRecord, readLibrary, writeDraft, writeSaved } from '../src/storage/scenarios';
import { scenario } from './fixtures';

let root: Root;
let host: HTMLDivElement;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };

function mount() {
  act(() => root.render(createElement(App)));
}
function button(label: string) {
  const matches = Array.from(host.querySelectorAll('button')).filter(b => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === label);
  if (matches.length !== 1) throw new Error(`Expected one button named ${label}, got ${matches.length}`);
  return matches[0];
}
function click(label: string) {
  act(() => button(label).click());
}

beforeEach(() => {
  reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

describe('calculator interface', () => {
  it('defaults to System, toggles theme and preserves preference on a new mount', () => {
    mount();
    expect(host.querySelector('.shell')?.getAttribute('data-theme')).toBe('system');
    click('Settings');
    click('Light');
    expect(localStorage.getItem('optionpilot.theme')).toBe('light');
    expect(button('Light').getAttribute('aria-pressed')).toBe('true');
    act(() => root.unmount());
    root = createRoot(host);
    mount();
    expect(host.querySelector('.shell')?.getAttribute('data-theme')).toBe('light');
    click('Settings');
    click('Dark');
    expect(host.querySelector('.shell')?.getAttribute('data-theme')).toBe('dark');
    const language = host.querySelector<HTMLSelectElement>('select[aria-label*="Language"]')!;
    expect(language.value).toBe('English');
    expect(language.disabled).toBe(true);
  });

  it('toggles desktop navigation and opens and closes the mobile drawer by keyboard', () => {
    mount();
    expect(button('Collapse sidebar').getAttribute('aria-expanded')).toBe('true');
    click('Collapse sidebar');
    expect(host.querySelector('.shell')?.classList.contains('sidebar-collapsed')).toBe(true);
    expect(button('Expand sidebar').getAttribute('aria-expanded')).toBe('false');
    click('Expand sidebar');
    click('Open navigation');
    expect(host.querySelector('aside.sidebar')?.classList.contains('open')).toBe(true);
    expect(document.activeElement?.classList.contains('side-close')).toBe(true);
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(host.querySelector('aside.sidebar')?.classList.contains('open')).toBe(false);
    expect(document.activeElement).toBe(button('Open navigation'));
  });

  it('renders currency and risk outputs and persists loaded and saved scenarios', () => {
    writeDraft(scenario);
    writeSaved([{ id: 'saved-1', name: 'Earlier plan', createdAt: '2026-01-01', scenario: { ...scenario, usdInr: 10 } }]);
    mount();
    expect(host.textContent).toContain('Expected BTC move and terminal bands');
    expect(host.textContent).toContain('3σ');
    expect(host.textContent).toContain('Maximum quantity by entry cash');
    expect(host.textContent).toContain('INR');
    click('Earlier plan');
    expect(readDraft()?.usdInr).toBe(10);
    expect(readDraftRecord()?.metadata).toEqual({ name: 'Earlier plan', id: 'saved-1', createdAt: '2026-01-01', exportedAt: undefined });
    vi.spyOn(window, 'prompt').mockReturnValue('Renamed plan');
    click('Rename Earlier plan');
    expect(readLibrary().saved.some(s => s.name === 'Renamed plan')).toBe(true);
    click('Save scenario');
    expect(readLibrary().saved).toHaveLength(2);
  });

  it('imports a scenario as an active draft and clears data only after confirmation', async () => {
    mount();
    const input = host.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', { value: [{ text: async () => exportScenario(scenario, 'Import fixture') }] });
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
    expect(readDraft()).toEqual(scenario);
    expect(readDraftRecord()?.metadata).toMatchObject({ name: 'Import fixture', exportedAt: expect.any(String) });
    expect(host.querySelector<HTMLInputElement>('.scenario-name input')?.value).toBe('Import fixture');
    const decision = vi.spyOn(window, 'confirm').mockReturnValue(false);
    click('Clear local calculator data');
    expect(readDraft()).toEqual(scenario);
    localStorage.setItem('optionpilot.theme', 'dark');
    decision.mockReturnValue(true);
    click('Clear local calculator data');
    expect(readDraft()).toBeNull();
    expect(localStorage.getItem('optionpilot.theme')).toBe('dark');
  });

  it('shows actionable calculation exceptions for valid-shaped extreme inputs', () => {
    writeDraft({ ...scenario, usdInr: 1e308 });
    mount();
    expect(host.querySelector('[role=alert]')?.textContent).toContain('Theoretical INR premium exceeds');
  });

  it('surfaces malformed saved data and blocks UI saves without replacing the original', () => {
    const raw = '{"schemaVersion":3,"items":[broken';
    localStorage.setItem('optionpilot.calculator.saved.v3', raw);
    writeDraft(scenario);
    mount();
    expect(host.textContent).toContain('Saved-plan data is malformed');
    click('Save scenario');
    expect(host.querySelector('[role=status]')?.textContent).toContain('Saved-plan data is malformed');
    expect(localStorage.getItem('optionpilot.calculator.saved.v3')).toBe(raw);
  });

  it('shows a preservation notice and keeps invalid records through UI rename and delete', () => {
    const valid = { id: 'saved-1', name: 'Earlier plan', createdAt: '2026-01-01', scenario };
    const invalid = { id: 'broken', name: 'Broken', createdAt: '2026-01-02', scenario: { ...scenario, optionType: 'other' } };
    localStorage.setItem('optionpilot.calculator.saved.v3', JSON.stringify({ schemaVersion: 3, items: [valid, invalid] }));
    mount();
    expect(host.textContent).toContain('1 saved-plan record(s) could not be decoded');
    vi.spyOn(window, 'prompt').mockReturnValue('Renamed plan');
    click('Rename Earlier plan');
    let items = JSON.parse(localStorage.getItem('optionpilot.calculator.saved.v3')!).items;
    expect(items).toEqual([{ ...valid, name: 'Renamed plan' }, invalid]);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    click('Delete Renamed plan');
    items = JSON.parse(localStorage.getItem('optionpilot.calculator.saved.v3')!).items;
    expect(items).toEqual([invalid]);
  });
});
