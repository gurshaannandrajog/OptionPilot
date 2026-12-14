import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const pagePath = '/assets/bitcoin';
const dashboardKey = 'optionpilot.platform.dashboard.last.v2:bitcoin/overview';
const viewportKey = 'optionpilot.platform.viewport.v1:bitcoin%2Foverview%3A1a%3Agraphs%3Aprice:price:1h';
const root = '[data-workspace-id="1a"]';
const other = '[data-workspace-id="1b"]';
const graph = (workspace, id) => workspace + ' [data-window-zone="graphs"][data-window-id="' + id + '"]';
const price = graph(root, 'price');
const canvas = price + ' .op-chart-canvas';

export async function auditWorkspace({ cdp, ev, q, waitFor, dimensions, go, click, mouse, drag, at, reset, setSelect, output }) {
  const stored = key => 'JSON.parse(localStorage.getItem(' + JSON.stringify(key) + '))';
  const write = (key, value) => ev('localStorage.setItem(' + JSON.stringify(key) + ', ' + JSON.stringify(JSON.stringify(value)) + ')');
  const entries = name => 'performance.getEntriesByName("optionpilot:' + name + '").map(entry => entry.detail)';
  const settings = 'dialog[aria-label="Chart settings"]';
  const frame = () => ev('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))');
  const canDraw = `(() => {
    const plot = ${q(canvas + ' table tr:first-child td:nth-child(2) canvas')};
    if (!plot?.width || !plot.height) return false;
    const pixels = plot.getContext('2d').getImageData(0, 0, plot.width, plot.height).data;
    for (let i = 0; i < pixels.length; i += 4) {
      if ((pixels[i] === 16 && pixels[i + 1] === 185 && pixels[i + 2] === 129) ||
          (pixels[i] === 220 && pixels[i + 1] === 38 && pixels[i + 2] === 38)) return true;
    }
    return false;
  })()`;

  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'globalThis.optionPilotWorkspaceDiagnostics = true' });
  await dimensions(1440, 850);
  await go(pagePath, 'Bitcoin Overview');
  await reset();
  const baseline = await ev(stored(dashboardKey));
  await waitFor(canDraw);

  async function scale(value) {
    await click('Chart settings for Bitcoin price', price);
    const selector = settings + ' .op-chart-options select';
    await waitFor(q(selector));
    await setSelect(selector, value);
    await click('Close Chart settings', settings);
    await waitFor(canDraw);
  }

  async function checkReload(expected, manual) {
    await cdp('Page.reload');
    const marks = entries('viewport-restored') + '.filter(mark => mark.scope.endsWith(":1a:graphs:price"))';
    await waitFor(marks + '.length > 0');
    const mark = await ev(marks + '[0]');
    assert.equal(mark.scale, expected);
    assert.equal(mark.autoScale, !manual);
    assert.ok(Number.isFinite(mark.vertical?.from) && Number.isFinite(mark.vertical?.to));
    assert.ok(Math.abs(mark.logical.from - historical.logical.from) < 1 && Math.abs(mark.logical.to - historical.logical.to) < 1,
      JSON.stringify({ mark, expected: historical.logical }));
    if (manual) assert.deepEqual(mark.vertical, { from: manual.from, to: manual.to });
    await waitFor(canDraw);
    return mark;
  }

  async function axisDrag() {
    const axis = canvas + ' table tr:first-child td:last-child';
    await drag(await at(axis, 0.5, 0.32), await at(axis, 0.5, 0.68));
  }

  await click('Zoom in', price);
  await waitFor(stored(viewportKey));
  const zoomed = await ev(stored(viewportKey));
  await click('Pan earlier', price);
  await waitFor(stored(viewportKey) + '?.followsLatest === false && ' + stored(viewportKey) + '.logical.from !== ' + zoomed.logical.from);
  const historical = await ev(stored(viewportKey));
  await axisDrag();
  await waitFor(stored(viewportKey) + '?.vertical?.scale === "regular"');
  const manual = (await ev(stored(viewportKey))).vertical;
  const scales = { regular: await checkReload('regular', manual) };

  for (const mode of ['logarithmic', 'percentage']) {
    await scale(mode);
    await write(viewportKey, { ...historical, vertical: { ...manual, scale: mode } });
    scales[mode] = await checkReload(mode);
    if (mode === 'logarithmic') {
      await write(viewportKey, { ...historical, vertical: { from: null, to: null, scale: mode } });
      scales.logarithmicCorruptRecord = await checkReload(mode);
    }
    await axisDrag();
    await waitFor(stored(viewportKey) + ' && !' + stored(viewportKey) + '.vertical');
    await waitFor(canDraw);
  }
  console.log('PASS finite regular manual scale, logarithmic and percentage autoscale, historical viewport and candle pixels after refresh');

  const seed = structuredClone(baseline);
  for (const workspace of Object.values(seed.workspaces)) {
    const grid = workspace.grids.graphs;
    const rows = workspace.outer.graphs.h * (grid.subdivision === 'wide' ? 2 : 3);
    const [first, second] = ['price', 'peer'].map((id, index) => {
      const rect = { x: 2 * index, y: 0, w: 2, h: rows };
      return { id, definitionId: 'price', rect, preferred: rect, visible: true, chartOnly: false, overflow: false,
        timeframeOverride: index === 0 ? '1h' : '4h' };
    });
    grid.items = [first, second];
    workspace.charts = Object.fromEntries(grid.items.map(item => ['graphs:' + item.id, {
      type: 'candlestick', timeframe: item.timeframeOverride, indicators: [], overlays: [], levels: [],
      scale: 'regular', grid: true, crosshair: true,
    }]));
    workspace.syncRange = true;
    workspace.syncCrosshair = true;
  }
  await write(dashboardKey, seed);
  await ev('localStorage.removeItem(' + JSON.stringify(viewportKey) + ')');
  await cdp('Page.reload');
  await waitFor('document.querySelectorAll(".op-chart-canvas:has(canvas)").length === 4');
  await frame();
  await frame();
  await ev('performance.clearMarks("optionpilot:chart-range-sent"); performance.clearMarks("optionpilot:chart-range-received")');
  await click('Zoom in', price);
  const rangeFrom = entries('chart-range-sent') + '.filter(mark => mark.scope.endsWith(":1a:graphs:price"))';
  const rangeTo = entries('chart-range-received') + '.filter(mark => mark.scope.endsWith(":1a:graphs:peer"))';
  await waitFor(rangeTo + '.length > 0');
  const ranges = await ev('({ sent: ' + rangeFrom + ', received: ' + rangeTo + ' })');
  const sent = ranges.sent.at(-1)?.range;
  const received = ranges.received.at(-1);
  assert.deepEqual(received.range, sent);
  for (const edge of ['from', 'to']) assert.ok(Math.abs(received.visible[edge] - sent[edge]) <= 4 * 3600, JSON.stringify(received));
  assert.equal(await ev(entries('chart-range-received') + '.some(mark => mark.scope.includes(":1b:"))'), false);

  const crosshairTo = entries('chart-crosshair-received') + '.filter(mark => mark.scope.endsWith(":1a:graphs:peer"))';
  const crosshairSource = price + ' .op-chart-canvas table tr:first-child td:nth-child(2)';
  await ev(q(crosshairSource) + '.scrollIntoView({block:"center",inline:"nearest"})');
  await frame();
  await ev('performance.clearMarks("optionpilot:chart-crosshair-sent"); performance.clearMarks("optionpilot:chart-crosshair-received")');
  const pointAndHit = await ev(`(() => {
    const rect = ${q(crosshairSource)}.getBoundingClientRect();
    const y = rect.y + Math.min(rect.height / 3, 18);
    const hit = document.elementFromPoint(rect.x + rect.width / 2, y);
    return { y, chart: hit?.closest('[data-window-zone="graphs"]')?.dataset.windowId,
      canvas: Boolean(hit?.closest('.op-chart-canvas')), hit: hit?.outerHTML.slice(0, 180) };
  })()`);
  assert.ok(pointAndHit.chart === 'price' && pointAndHit.canvas, JSON.stringify(pointAndHit));
  for (let step = 1; step < 30; step++) {
    const point = await at(crosshairSource, step / 30);
    await mouse('mouseMoved', { x: point.x, y: pointAndHit.y });
    await frame();
    if (await ev(crosshairTo + '.some(mark => mark.time && mark.drawn) && ' + crosshairTo + '.some(mark => mark.time && !mark.drawn)')) break;
  }
  const crosshairs = await ev(crosshairTo);
  const crosshairFrom = await ev(entries('chart-crosshair-sent') + '.filter(mark => mark.scope.endsWith(":1a:graphs:price"))');
  const aligned = crosshairs.find(mark => mark.time && mark.drawn);
  const missing = crosshairs.find(mark => mark.time && !mark.drawn);
  assert.ok(aligned && missing, JSON.stringify({ crosshairs, crosshairFrom, pointAndHit }));
  assert.equal(aligned.time % (4 * 3600), 0);
  assert.notEqual(missing.time % (4 * 3600), 0);
  assert.ok(crosshairFrom.some(mark => mark.time === aligned.time) && crosshairFrom.some(mark => mark.time === missing.time));
  assert.equal(await ev(entries('chart-crosshair-received') + '.some(mark => mark.scope.includes(":1b:"))'), false);
  console.log('PASS chart range sync across 1h and 4h, crosshair match and missing-bar clearing, and workspace isolation');

  const stripSeed = structuredClone(baseline);
  const grid = stripSeed.workspaces['1a'].grids.graphs;
  grid.presentation = 'strip';
  const first = { ...grid.items[0], overflow: false };
  grid.items = [first, ...Array.from({ length: 53 }, (_, index) => ({ ...first, id: 'strip-' + (index + 1), overflow: true }))];
  await write(dashboardKey, stripSeed);
  await cdp('Page.reload');
  const strip = root + ' [aria-label="Graphs"] .op-strip';
  const last = graph(root, 'strip-53');
  await waitFor(q(strip) + '?.querySelectorAll("[data-window-zone=graphs]").length === 54');
  const middle = await at(strip, 0.55, 0.5);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', ...middle, deltaX: 5000, deltaY: 0 });
  await waitFor(q(strip) + '.scrollLeft > 3000');
  const scroll = await ev(q(strip) + '.scrollLeft');
  await ev(q(last) + '.focus()');
  await waitFor(q(strip) + '.scrollLeft > ' + scroll);
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
  const reordered = await ev(stored(dashboardKey) + '.workspaces["1a"].grids.graphs.items.map(item => item.id)');
  assert.equal(reordered.length, 54);
  assert.equal(new Set(reordered).size, 54);
  assert.deepEqual(reordered.slice(-3), ['strip-51', 'strip-53', 'strip-52']);
  await ev('Promise.all(' + q(strip) + '.getAnimations({subtree:true}).map(animation => animation.finished.catch(() => {})))');
  const dragSource = await at(graph(root, 'strip-53') + ' .op-tile-title');
  const dragTarget = await at(graph(root, 'strip-52') + ' .op-tile-title');
  await drag(dragSource, dragTarget);
  const finalOrder = await ev(stored(dashboardKey) + '.workspaces["1a"].grids.graphs.items.map(item => item.id)');
  assert.deepEqual(finalOrder, grid.items.map(item => item.id));
  console.log('PASS 54-chart Strip wheel scrolling, focus, keyboard reorder and pointer reorder');

  await writeFile(resolve(output, 'audit-browser.json'), JSON.stringify({ scales, ranges, aligned, missing,
    strip: { horizontalWheelOffset: scroll, configured: finalOrder.length, keyboardOrder: reordered, pointerOrder: finalOrder } }, null, 2));
}
