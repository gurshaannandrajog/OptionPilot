import assert from 'node:assert/strict';
import { cpus, release, totalmem } from 'node:os';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const measure = (samples, fraction) => {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted.length ? Number(sorted[Math.ceil(sorted.length * fraction) - 1].toFixed(2)) : null;
};
const summary = samples => ({ n: samples.length, p50: measure(samples, 0.5), p95: measure(samples, 0.95),
  p99: measure(samples, 0.99), maximum: measure(samples, 1) });

function paintSamples(trace, domTimings) {
  const marks = trace.filter(event => event.name === 'optionpilot:preview-commit').sort((a, b) => a.ts - b.ts);
  const paints = trace.filter(event => event.name === 'Paint').sort((a, b) => a.ts - b.ts);
  if (marks.length !== domTimings.length) return [];
  return marks.flatMap((mark, index) => {
    const next = marks[index + 1];
    const paint = paints.find(event => event.pid === mark.pid && event.tid === mark.tid && event.ts >= mark.ts
      && (!next || event.ts < next.ts));
    return paint ? [{ index, commitUs: mark.ts, paintUs: paint.ts, paintDurationUs: paint.dur ?? 0,
      pid: mark.pid, tid: mark.tid, latencyMs: domTimings[index] + (paint.ts + (paint.dur ?? 0) - mark.ts) / 1000 }] : [];
  });
}

function threadActivity(events) {
  return Object.fromEntries(['FunctionCall', 'UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize'].map(name => {
    const durations = events.filter(event => event.name === name && event.ph === 'X').map(event => (event.dur ?? 0) / 1000);
    return [name, { events: durations.length, milliseconds: Number(durations.reduce((sum, duration) => sum + duration, 0).toFixed(2)) }];
  }));
}

export async function profileWorkspace({ cdp, ev, q, waitFor, dimensions, go, click, mouse, at, escape, reset, output, base, trace, lifecycleOnly, denseOnly }) {
  const scope = '/assets/bitcoin';
  const modeKey = 'optionpilot.platform.data-mode.v1';
  const key = 'optionpilot.platform.dashboard.last.v2:bitcoin/overview';
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'globalThis.optionPilotWorkspaceDiagnostics = true' });
  await dimensions(1440, 850);
  await go(scope, 'Bitcoin Overview');
  await reset();
  const baseline = await ev('localStorage.getItem(' + JSON.stringify(key) + ')');
  assert.ok(baseline, 'Reset should persist a baseline fixture');
  const frame = () => ev('new Promise(resolve => requestAnimationFrame(() => setTimeout(() => resolve(true), 0)))');
  const results = [];
  const device = { cpu: cpus()[0]?.model, logicalProcessors: cpus().length, ramGiB: Math.round(totalmem() / 2 ** 30),
    osRelease: release(), browser: await ev('navigator.userAgent'), viewport: '1440 × 850', scale: 1, zoom: '100%',
    sidebarWidthCssPx: await ev(q('.op-workspace') + '.getBoundingClientRect().left'),
    build: 'npm run build and Vite local preview', profile: 'headless Edge, GPU disabled, unthrottled',
    refreshRate: 'Headless frame scheduling. Physical display refresh was not measured.' };
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `globalThis.profilePointer = { moves: 0, unpressed: 0, got: 0, lost: 0, cancel: 0 };
    addEventListener('pointerdown', event => { globalThis.profilePointerId = event.pointerId; }, true);
    addEventListener('pointermove', event => {
      if (globalThis.measureGesture) {
        profilePointer.moves++;
        if (event.buttons !== 1) profilePointer.unpressed++;
      }
    }, true);
    for (const [name, key] of [['gotpointercapture', 'got'], ['lostpointercapture', 'lost'], ['pointercancel', 'cancel']]) {
      addEventListener(name, () => { if (globalThis.measureGesture) profilePointer[key]++; }, true);
    }` });

  const workloads = denseOnly ? ['list', 'strip'].map(presentation => ({ count: 54, presentation }))
    : (lifecycleOnly ? [54] : [0, 9, 27, 54]).map(count => ({ count, presentation: 'grid' }));
  const methodology = '54 pressed CDP moves per primary and two primary workspaces per repetition, followed by deliberate Escape. The outer Grid preview does not resize chart canvases. Geometry times changed snapped candidates. Input-to-paint adds input-to-commit User Timing to the first same-thread Paint ending after commit and starting before the next preview commit. Two animation frames provide a secondary scheduling measure. Percentiles use nearest rank.';
  const evidenceFile = resolve(output, lifecycleOnly ? 'lifecycle.json' : denseOnly ? 'performance-dense.json' : 'performance.json');
  for (const { count, presentation } of workloads) {
    const seed = JSON.parse(baseline);
    for (const config of Object.values(seed.workspaces)) {
      const grid = config.grids.graphs, outer = config.outer.graphs;
      grid.presentation = presentation;
      const columns = outer.w * (grid.subdivision === 'wide' ? 3 : 2);
      const rows = outer.h * (grid.subdivision === 'wide' ? 2 : 3);
      grid.items = Array.from({ length: count }, (_, i) => {
        const rect = { x: i % columns, y: Math.floor(i / columns) % rows, w: 1, h: 1 };
        return { id: 'profile-' + i, definitionId: 'price', rect, preferred: rect,
          visible: true, chartOnly: false, overflow: i >= columns * rows };
      });
      config.charts = {};
    }
    await ev('localStorage.setItem(' + JSON.stringify(key) + ', ' + JSON.stringify(JSON.stringify(seed)) + '); localStorage.setItem('
      + JSON.stringify(modeKey) + ', "demo")');
    await cdp('Page.reload');
    await waitFor(q('[data-workspace-id="1b"][data-fitted="true"]'));
    const expectedCharts = Object.values(seed.workspaces).reduce((total, config) =>
      total + config.grids.graphs.items.filter(item => presentation !== 'grid' || !item.overflow).length, 0);
    await waitFor('document.querySelectorAll(".op-chart-canvas:has(canvas)").length === ' + expectedCharts);
    if (lifecycleOnly) continue;
    const chartCounts = await ev(`Object.fromEntries(['1a', '1b'].map(id => {
      const region = document.querySelector('[data-workspace-id="' + id + '"] [aria-label="Graphs"]');
      return [id, { visible: region.querySelectorAll('[data-window-zone="graphs"]').length,
        mounted: region.querySelectorAll('.op-chart-canvas:has(canvas)').length,
        activelyResizedDuringPreview: 0 }];
    }))`);
    for (const value of Object.values(chartCounts)) value.configured = count;
    await frame();
    await frame();
    const runs = [];
    const rawRuns = [];
    for (let run = 0; run < (denseOnly ? 1 : 3); run++) {
      await ev('performance.clearMeasures(); performance.clearMarks("optionpilot:gesture-tracks-changed"); performance.clearMarks("optionpilot:gesture-pointer-interrupted")');
      await ev(`Object.assign(profilePointer, { moves: 0, unpressed: 0, got: 0, lost: 0, cancel: 0 })`);
      await trace.start();
      for (const instance of ['1a', '1b']) {
        const root = '[data-workspace-id="' + instance + '"]';
        await ev(q(root) + '.scrollIntoView({block:"start"})');
        await frame();
        const edge = root + ' [data-window-zone="outer"][data-window-id="cards"] > [data-edge=e]';
        const handle = await at(edge);
        const short = await at(root + ' .op-outer', 0.33, 0.10);
        const wide = await at(root + ' .op-outer', 0.98, 0.10);
        await mouse('mouseMoved', handle);
        await ev('globalThis.measureGesture = true');
        await mouse('mousePressed', handle, true);
        for (let step = 0; step < 54; step++) {
          await mouse('mouseMoved', step % 2 ? wide : short, true);
          await frame();
        }
        assert.equal(await ev(q(edge) + '.hasPointerCapture(profilePointerId) && ' + q('.op-gesture-ghost') + ' !== null'), true,
          'Capture and preview must survive the entire pressed gesture');
        await ev('globalThis.measureGesture = false');
        await escape();
        await mouse('mouseReleased', wide);
      }
      await frame();
      await frame();
      const events = await trace.stop();
      const timings = await ev('Object.fromEntries(["geometry","preview-dom","preview-frame","gesture-tracks-changed","gesture-pointer-interrupted"].map(key => [key, performance.getEntriesByName("optionpilot:"+key).map(entry => entry.duration)]))');
      const pointer = await ev('profilePointer');
      const paints = paintSamples(events, timings['preview-dom']);
      runs.push({ geometry: summary(timings.geometry), previewDom: summary(timings['preview-dom']),
        mainThreadPaint: summary(paints.map(sample => sample.latencyMs)), pointer,
        changedCandidates: timings.geometry.length, unmatchedPreviewCommits: timings['preview-dom'].length - paints.length,
        trackCancellations: timings['gesture-tracks-changed'].length, pointerCancellations: timings['gesture-pointer-interrupted'].length,
        previewFrameUpperBound: summary(timings['preview-frame']), threadActivity: threadActivity(events) });
      rawRuns.push({ timings, paints });
      assert.deepEqual(pointer, { moves: 108, unpressed: 0, got: 2, lost: 0, cancel: 0 });
      assert.equal(timings['gesture-tracks-changed'].length + timings['gesture-pointer-interrupted'].length, 0);
      assert.ok(paints.length >= 100, 'Each repetition needs at least 100 matched paints');
    }
    const sample = { presentation, configuredGraphsPerWorkspace: count, chartCounts, runs };
    results.push({ ...sample, rawRuns });
    console.log('WORKSPACE PROFILE', JSON.stringify(sample));
    await writeFile(evidenceFile, JSON.stringify({ device, results, methodology }, null, 2));
  }

  if (denseOnly) {
    await ev('localStorage.setItem(' + JSON.stringify(key) + ', ' + JSON.stringify(baseline) + ')');
    await cdp('Page.reload');
    const chartResize = await profileChartResize({ cdp, ev, q, waitFor, mouse, at, frame, trace });
    await writeFile(evidenceFile, JSON.stringify({ device, results, methodology, chartResize }, null, 2));
    console.log('CHART RESIZE PROFILE', JSON.stringify({ redraw: chartResize.redraw, paint: chartResize.paint }));
    return;
  }
  const counterExpression = 'Object.fromEntries(["chart-mounted","chart-disposed","chart-subscribed","chart-unsubscribed"].map(key => [key, performance.getEntriesByName("optionpilot:"+key).length]))';
  const counters = () => ev(counterExpression);
  const live = count => ({ charts: count['chart-mounted'] - count['chart-disposed'],
    subscriptions: count['chart-subscribed'] - count['chart-unsubscribed'] });
  const mounted = live(await counters());
  const waitForLive = expected => waitFor(`(() => {
    const counts = ${counterExpression};
    return counts['chart-mounted'] - counts['chart-disposed'] === ${expected} &&
      counts['chart-subscribed'] - counts['chart-unsubscribed'] === ${expected * 2};
  })()`);
  const root = '[data-workspace-id="1a"]';
  for (let cycle = 0; cycle < 10; cycle++) {
    await click('Maximize graphs', root);
    await click('Restore graphs', root);
    await click('Minimize graphs', root);
    await click('Restore graphs', root);
  }
  await frame();
  const restored = live(await counters());
  assert.deepEqual(restored, mounted);
  const modalCycles = lifecycleOnly ? 10 : 1;
  const firstChart = root + ' [data-window-zone="graphs"][data-window-id="profile-0"]';
  for (let cycle = 0; cycle < modalCycles; cycle++) {
    await click('Expand Bitcoin price chart', firstChart);
    await waitFor(q('dialog.op-chart-dialog .op-chart-canvas:has(canvas)'));
    await waitForLive(mounted.charts);
    await click('Close Bitcoin price chart', 'dialog.op-chart-dialog');
    await waitFor(q(firstChart + ' .op-chart-canvas:has(canvas)'));
    await waitForLive(mounted.charts);
  }
  async function presentation(workspace, value) {
    await click('Graphs settings', workspace);
    await ev('(() => { const field = ' + q('dialog[aria-label="Graphs settings"] select') + '; field.value = ' + JSON.stringify(value)
      + '; field.dispatchEvent(new Event("change",{bubbles:true})); })()');
    await click('Close Graphs settings', 'dialog[aria-label="Graphs settings"]');
  }
  const presentationCycles = lifecycleOnly ? 10 : 1;
  const densePresentations = [];
  for (let cycle = 0; cycle < presentationCycles; cycle++) {
    const modes = {};
    for (const value of ['list', 'strip', 'grid']) {
      await presentation(root, value);
      await presentation('[data-workspace-id="1b"]', value);
      const expected = value === 'grid' ? mounted.charts : 108;
      await waitFor('document.querySelectorAll(".op-chart-canvas:has(canvas)").length === ' + expected);
      await waitForLive(expected);
      modes[value] = live(await counters());
    }
    densePresentations.push(modes);
  }
  const navigate = (path, title) => ev('history.pushState({}, "", ' + JSON.stringify(base + path) + '); dispatchEvent(new PopStateEvent("popstate"))')
    .then(() => waitFor('document.querySelector("h1")?.textContent === ' + JSON.stringify(title)));
  const routeCycles = lifecycleOnly ? 10 : 1;
  const routes = [];
  for (let cycle = 0; cycle < routeCycles; cycle++) {
    await navigate('/calculators', 'Calculators');
    await waitForLive(0);
    const unmounted = live(await counters());
    await navigate(scope, 'Bitcoin Overview');
    await waitForLive(mounted.charts);
    await waitFor('document.querySelectorAll(".op-chart-canvas:has(canvas)").length === ' + mounted.charts);
    routes.push({ unmounted, remounted: live(await counters()) });
  }
  await navigate('/calculators', 'Calculators');
  await waitForLive(0);
  const unmounted = live(await counters());
  const report = { device, results, lifecycle: { focusCycles: 10, modalCycles, presentationCycles, routeCycles,
    mounted, restored, densePresentations, routes, unmounted }, methodology };
  await writeFile(evidenceFile, JSON.stringify(report, null, 2));
  console.log('PROFILE DEVICE AND LIFECYCLE', JSON.stringify({ device, lifecycle: report.lifecycle }));
}

async function profileChartResize({ cdp, ev, q, waitFor, mouse, at, frame, trace }) {
  const chart = '[data-workspace-id="1a"] [data-window-zone="graphs"][data-window-id="price"]';
  const pane = chart + ' .op-chart-canvas table tr:first-child td:nth-child(2) canvas:first-child';
  const edge = chart + ' > [data-edge=e]';
  await waitFor(q(pane) + '?.width > 0');
  await ev(q(chart) + '.scrollIntoView({block:"nearest"})');
  await frame();
  await ev(`(() => {
    const pane = ${q(pane)};
    const original = CanvasRenderingContext2D.prototype.fillRect;
    addEventListener('pointerup', event => {
      if (event.button !== 0) return;
      globalThis.resizeSample = { start: event.timeStamp, before: pane.width };
    }, true);
    CanvasRenderingContext2D.prototype.fillRect = function (...args) {
      const result = original.apply(this, args);
      if (this.canvas === pane && globalThis.resizeSample && pane.width !== resizeSample.before && resizeSample.end === undefined) {
        resizeSample.end = performance.mark('optionpilot:chart-size-redrawn').startTime;
        resizeSample.after = pane.width;
      }
      return result;
    };
  })()`);
  const width = await ev(q(chart) + '.getBoundingClientRect().width');
  const columns = await ev('Number(' + q(chart) + '.parentElement.dataset.columns)');
  await trace.start();
  const raw = [];
  for (let step = 0; step < 8; step++) {
    await ev('globalThis.resizeSample = undefined');
    const handle = await at(edge);
    const target = { x: handle.x + (step % 2 ? 1 : -1) * width / columns, y: handle.y };
    await mouse('mouseMoved', handle);
    await mouse('mousePressed', handle, true);
    await mouse('mouseMoved', target, true);
    await frame();
    await mouse('mouseReleased', target);
    await waitFor('resizeSample?.end !== undefined');
    raw.push(await ev('resizeSample'));
    await frame();
  }
  const events = await trace.stop();
  const matched = paintSamples(events.filter(event => event.name === 'Paint' || event.name === 'optionpilot:chart-size-redrawn')
    .map(event => event.name === 'optionpilot:chart-size-redrawn'
    ? { ...event, name: 'optionpilot:preview-commit' } : event), raw.map(sample => sample.end - sample.start));
  assert.equal(matched.length, raw.length);
  return { activelyResizedCharts: 1, device: await cdp('Browser.getVersion'), samples: raw, paints: matched,
    redraw: summary(raw.map(sample => sample.end - sample.start)), paint: summary(matched.map(sample => sample.latencyMs)),
    methodology: 'Eight committed east-edge resizes of a single chart. Measure pointer release to the first canvas fill at its new backing width, then match the first main-thread Paint. The test instruments only the chart canvas in a disposable browser.' };
}
