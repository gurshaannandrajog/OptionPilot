import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from '../src/platform/Platform';
import { translate } from '../src/platform/i18n';
import { notificationsKey } from '../src/platform/localRecords';
import { defaultPreferences, preferencesKey } from '../src/platform/userPreferences';

const context = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
let root: Root;
let host: HTMLDivElement;

async function mount(path: string) {
  await act(async () => {
    await import('../src/platform/charts/FinancialChart');
    root.render(createElement(MemoryRouter, { initialEntries: [path] }, createElement(Platform)));
  });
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
  vi.restoreAllMocks();
  act(() => root.unmount());
  host.remove();
  context.IS_REACT_ACT_ENVIRONMENT = false;
});

describe('Increment 1C audit remediation regressions', () => {
  it.each(['hi', 'mr', 'pa-IN'] as const)(
    'AUD-011: localizes previously unwrapped workspace, chart, and navigation labels (%s)',
    async locale => {
      localStorage.setItem(preferencesKey, JSON.stringify({
        ...defaultPreferences,
        general: { ...defaultPreferences.general, language: locale },
      }));
      await mount('/assets/bitcoin');

      const sidebarToggle = host.querySelector<HTMLButtonElement>('.op-desktop-menu');
      expect(sidebarToggle?.getAttribute('aria-label')).toBe(translate(locale, 'Collapse sidebar'));

      const crumbs = Array.from(host.querySelectorAll('.op-topbar .op-crumb')).map(el => el.textContent);
      expect(crumbs).toEqual([translate(locale, 'Markets'), translate(locale, 'Bitcoin')]);

      const addEmpty1b = host.querySelector('[data-workspace-id="1b"] [data-window-id="cards"] .op-no-items button');
      expect(addEmpty1b?.textContent?.trim()).not.toContain('metric cards');

      const chartCanvas = host.querySelector('.op-chart-canvas');
      expect(chartCanvas?.getAttribute('aria-label')).toBe(
        translate(locale, '{name} chart, demonstration data', { name: translate(locale, 'Bitcoin price') }),
      );

      const zoomIn = host.querySelectorAll('.op-chart-navigation button')[1];
      expect(zoomIn?.getAttribute('aria-label')).toBe(translate(locale, 'Zoom in'));

      const itemMenuBtn = host.querySelector<HTMLButtonElement>('[data-workspace-id="1a"] [data-window-id="price"] .op-item-actions button')!;
      act(() => itemMenuBtn.click());
      const dialog = host.querySelector('dialog[open]')!;
      const buttonLabels = Array.from(dialog.querySelectorAll('button')).map(b => b.textContent?.trim());
      expect(buttonLabels).not.toContain('Convert to chart');
      expect(buttonLabels).toContain(translate(locale, 'Convert to chart'));

      const dimNames = Array.from(dialog.querySelectorAll('.op-dimension-row > span')).map(s => s.textContent?.trim());
      expect(dimNames).toEqual([translate(locale, 'Width'), translate(locale, 'Height')]);

      const dimOutLabels = Array.from(dialog.querySelectorAll('.op-dimension-row output')).map(o => o.getAttribute('aria-label'));
      expect(dimOutLabels).not.toContain('Current width');
      expect(dimOutLabels).not.toContain('Current height');

      const previewLabel = dialog.querySelector('.op-geometry-preview')?.getAttribute('aria-label') ?? '';
      expect(previewLabel).not.toContain('grid.');
      expect(previewLabel).not.toContain('Size');
    },
  );

  it('AUD-016: distinguishes Hindi Demo terminology from Display terminology', () => {
    expect(translate('hi', 'Demo')).not.toBe(translate('hi', 'Display'));
    expect(translate('hi', 'Demonstration')).not.toBe(translate('hi', 'Display'));
  });

  it('AUD-012: guides users to Data controls on corrupt preferences and distinguishes read errors from write failures', async () => {
    localStorage.setItem(preferencesKey, '{corrupt');
    await mount('/settings/general');

    expect(localStorage.getItem(preferencesKey)).toBe('{corrupt');
    const recoveryLink = host.querySelector('a[href="/settings/data"]');
    expect(recoveryLink).not.toBeNull();

    const notifications = JSON.parse(localStorage.getItem(notificationsKey) ?? '[]');
    expect(notifications.some((n: { code: string }) => n.code === 'settings-storage')).toBe(false);

    const langSelect = host.querySelector<HTMLSelectElement>('#control-language')!;
    act(() => {
      langSelect.value = 'hi';
      langSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(localStorage.getItem(preferencesKey)).toBe('{corrupt');
    const noticesText = Array.from(host.querySelectorAll('.op-settings-notice')).map(n => n.textContent).join(' ');
    expect(noticesText).not.toContain('Preferences could not be saved in this browser.');
    expect(noticesText).toContain('Local storage and data controls');
  });

  it('AUD-015: indexes Notifications, Profile, Data controls, and future Account entries in Settings search', async () => {
    await mount('/settings/general');
    const searchInput = host.querySelector<HTMLInputElement>('.op-settings-search input')!;

    for (const [query, expectedPath] of [
      ['Export preferences', '/settings/data#setting-export'],
      ['Display name', '/settings/account#setting-displayName'],
      ['Application notices', '/settings/notifications#setting-notification-application'],
      ['Security and login', '/settings/account#setting-security'],
      ['Billing', '/settings/account#setting-billing'],
      ['Usage', '/settings/account#setting-usage'],
    ] as const) {
      act(() => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setter.call(searchInput, query);
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      });
      const resultBtn = Array.from(host.querySelectorAll<HTMLButtonElement>('.op-results button'))
        .find(b => b.textContent?.includes(query));
      expect(resultBtn, `Expected search result for ${query}`).toBeDefined();
      act(() => resultBtn!.click());
      const anchor = expectedPath.split('#')[1];
      expect(host.querySelector(`#${anchor}`)).not.toBeNull();
    }

    // Verify future account entries are clearly unavailable and have no credential inputs
    expect(host.querySelectorAll('.op-settings-content input[type="password"]')).toHaveLength(0);
    expect(host.querySelector('#setting-billing')?.textContent).toContain('Planned');
  });

  it('AUD-012: does not emit settings-storage on getItem failure, and emits it only when a write fails', async () => {
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, key: string) {
      if (key === preferencesKey) throw new Error('storage read blocked');
      return Storage.prototype.getItem.wrappedMethod
        ? Storage.prototype.getItem.wrappedMethod.call(this, key)
        : null;
    });
    // Use a clean in-memory map for non-preferences keys so notifications can still be inspected
    const store = new Map<string, string>();
    getItemSpy.mockImplementation((key: string) => {
      if (key === preferencesKey) throw new Error('storage read blocked');
      return store.get(key) ?? null;
    });
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key: string, val: string) => {
      store.set(key, val);
    });

    await mount('/settings/general');

    const afterReadFailure = JSON.parse(store.get(notificationsKey) ?? '[]') as { code: string }[];
    expect(afterReadFailure.some(n => n.code === 'settings-storage')).toBe(false);
    expect(afterReadFailure.some(n => n.code === 'settings-unavailable')).toBe(true);

    // Changing language while getItem throws must attempt zero preference writes and never emit settings-storage
    const langWhileBlocked = host.querySelector<HTMLSelectElement>('#control-language')!;
    act(() => {
      langWhileBlocked.value = 'hi';
      langWhileBlocked.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(setItemSpy).not.toHaveBeenCalledWith(preferencesKey, expect.anything());
    const afterBlockedEdit = JSON.parse(store.get(notificationsKey) ?? '[]') as { code: string }[];
    expect(afterBlockedEdit.some(n => n.code === 'settings-storage')).toBe(false);
    expect(afterBlockedEdit.some(n => n.code === 'settings-unavailable')).toBe(true);

    getItemSpy.mockRestore();
    setItemSpy.mockRestore();
    localStorage.clear();
    act(() => root.unmount());
    root = createRoot(host);

    const originalSetItem = Storage.prototype.setItem;
    const quotaSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, val: string) {
      if (key === preferencesKey) throw new DOMException('QuotaExceededError', 'QuotaExceededError');
      return originalSetItem.call(this, key, val);
    });
    await mount('/settings/general');
    const langSelect = host.querySelector<HTMLSelectElement>('#control-language')!;
    act(() => {
      langSelect.value = 'hi';
      langSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const afterWriteFailure = JSON.parse(localStorage.getItem(notificationsKey) ?? '[]') as { code: string }[];
    expect(afterWriteFailure.some(n => n.code === 'settings-storage')).toBe(true);
    quotaSpy.mockRestore();

    // Notification-storage failure must not create a feedback loop
    localStorage.clear();
    act(() => root.unmount());
    root = createRoot(host);
    const notifFailSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key: string) => {
      if (key === notificationsKey) throw new DOMException('QuotaExceededError', 'QuotaExceededError');
    });
    localStorage.setItem(preferencesKey, '{corrupt');
    await mount('/settings/general');
    expect(notifFailSpy).toHaveBeenCalledTimes(1);
    notifFailSpy.mockRestore();
  });

  it.each(['en', 'hi', 'mr', 'pa-IN'] as const)(
    'AUD-015: distinguishes Export preferences and Export theme in Settings search and focuses each control (%s)',
    async locale => {
      localStorage.setItem(preferencesKey, JSON.stringify({
        ...defaultPreferences,
        general: { ...defaultPreferences.general, language: locale },
      }));
      await mount('/settings/general');
      const searchInput = host.querySelector<HTMLInputElement>('.op-settings-search input')!;

      for (const [labelKey, expectedId] of [
        ['Export preferences', 'setting-export'],
        ['Export theme', 'setting-export-theme'],
      ] as const) {
        const localized = translate(locale, labelKey);
        act(() => {
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
          setter.call(searchInput, localized);
          searchInput.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>('.op-results button'));
        const resultBtn = buttons.find(b => b.textContent?.trim() === localized);
        expect(resultBtn, `Expected distinct search result "${localized}" (${locale})`).toBeDefined();
        act(() => resultBtn!.click());
        const target = host.querySelector<HTMLElement>(`#${expectedId}`);
        expect(target, `Expected control #${expectedId}`).not.toBeNull();
        expect(document.activeElement).toBe(target);
      }
    },
  );
});
