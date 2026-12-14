import { describe, expect, it } from 'vitest';
import { defaultDashboard, normalizeDashboard, snapshotDashboard, validChart, validDashboard, workspaceCatalogue } from '../src/platform/configuration';
import { defaultChart, indicatorGraphId } from '../src/platform/chartConfig';
import { demoTimes, indicatorFixture } from '../src/platform/demo';
import { assets } from '../src/platform/registry';
import { listTemplates, mutateTemplate, readLast, writeLast } from '../src/platform/templateStorage';

function memoryStorage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
}

const asset = assets[0];
const page = asset.pages[0];
const scope = 'bitcoin/overview';
const validate = (value: unknown) => validDashboard(value, asset, page);
const namedChart = (timeframe: '1h' | '1D') => ({
  id: 'chart', directory: 'global', name: 'BTC review', config: { ...defaultChart('price', timeframe) },
});

describe('platform storage', () => {
  it('includes complete chart defaults in saved dashboard snapshots', () => {
    const config = defaultDashboard(asset, page);
    const snapshot = snapshotDashboard(config, asset);
    expect(config.charts).toEqual({});
    expect(snapshot.charts['graphs:price']).toEqual(defaultChart('price', asset.defaults.timeframe));
    expect(validDashboard(snapshot, asset, page)).toBe(true);
  });

  it('stores dashboard snapshots separately from chart templates and last-used settings', () => {
    const storage = memoryStorage();
    const defaults = defaultDashboard(asset, page);
    const template = { id: 'dashboard', directory: scope, name: 'Overview', config: { ...defaults, charts: { 'graphs:price': namedChart('1h').config } } };
    mutateTemplate(storage, 'dashboard', template.id, template);
    mutateTemplate(storage, 'chart', 'chart', namedChart('1h'));
    mutateTemplate(storage, 'chart', 'chart', namedChart('1D'));
    writeLast(storage, 'chart', scope, namedChart('1D').config);
    writeLast(storage, 'dashboard', scope, { ...defaults, hidden: ['cards'] });
    expect(listTemplates(storage, 'dashboard', scope, validate).templates.map(t => t.config.charts['graphs:price'].timeframe)).toEqual(['1h']);
    expect(listTemplates(storage, 'chart', 'bitcoin/spot', validChart).templates[0].config.timeframe).toBe('1D');
    expect(readLast(storage, 'chart', scope, validChart, namedChart('1h').config).config.timeframe).toBe('1D');
    expect(readLast(storage, 'dashboard', scope, validate, defaults).config.hidden).toEqual(['cards']);
    expect(listTemplates(storage, 'dashboard', 'bitcoin/spot', validate).templates).toEqual([]);
  });

  it('preserves the rectangles selected by a legacy preset and drops only obsolete labels', () => {
    const legacy = { ...defaultDashboard(asset, page), preset: 'Chart Focus', layoutPreset: 'Chart Focus',
      outer: { cards: { x: 0, y: 0, w: 1, h: 1 }, graphs: { x: 1, y: 0, w: 2, h: 3 }, markets: { x: 0, y: 1, w: 1, h: 2 } },
    };
    expect(validate(legacy)).toBe(true);
    expect(normalizeDashboard(legacy)).toEqual({ ...defaultDashboard(asset, page), outer: legacy.outer });
    expect(legacy.preset).toBe('Chart Focus');
  });

  it('shares graph identities with known metrics and accepts independent multi-series indicator settings', () => {
    const ids = workspaceCatalogue(asset, page).graphs.map(metric => metric.id);
    expect(ids.filter(id => id === indicatorGraphId('Volume'))).toEqual(['volume']);
    expect(ids).toEqual(expect.arrayContaining(['indicator:rsi', 'indicator:macd', 'indicator:obv', 'indicator:dmi', 'indicator:atr']));
    const times = demoTimes('4h');
    expect(indicatorFixture('DMI', 14, times).map(series => series.name)).toEqual(['+DI', '−DI', 'ADX']);
    expect(indicatorFixture('MACD', 12, times).map(series => series.name)).toEqual(['MACD', 'Signal', 'Histogram']);
    const independent = defaultChart(indicatorGraphId('DMI'), '4h');
    expect(validChart(independent)).toBe(true);
    expect(validChart({ ...independent, study: { period: 0, color: 'Blue' } })).toBe(false);
  });

  it('falls back from corrupt last-used settings and preserves malformed directory data', () => {
    const storage = memoryStorage();
    const last = 'optionpilot.platform.dashboard.last.v1:' + scope;
    storage.setItem(last, '{broken');
    const defaults = defaultDashboard(asset, page);
    expect(readLast(storage, 'dashboard', scope, validate, defaults)).toMatchObject({ config: defaults, error: expect.any(String) });
    expect(storage.getItem(last)).toBe('{broken');

    const key = 'optionpilot.platform.chart.templates.v1';
    storage.setItem(key, '{}');
    expect(() => mutateTemplate(storage, 'chart', 'chart', namedChart('1h'))).toThrow('unreadable');
    expect(storage.getItem(key)).toBe('{}');
    storage.setItem(key, '[null]');
    mutateTemplate(storage, 'chart', 'chart', namedChart('1h'));
    expect(JSON.parse(storage.getItem(key)!)[0]).toBeNull();
    expect(listTemplates(storage, 'chart', scope, validChart)).toMatchObject({ templates: [namedChart('1h')], error: expect.any(String) });
  });
});
