import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';
import { profileWorkspace } from './workspace-profile.mjs';
import { auditWorkspace } from './workspace-audit.mjs';

const output = resolve(process.env.OPTIONPILOT_EVIDENCE_DIR ?? 'node_modules/.cache/optionpilot-workspace-smoke');
const profile = resolve(output, String(Date.now()));
const extension = resolve(profile, 'zoom-test');
await mkdir(extension, { recursive: true });
await writeFile(resolve(extension, 'manifest.json'), JSON.stringify({
  manifest_version: 3, name: 'OptionPilot zoom test', version: '1.0',
  background: { service_worker: 'worker.js' }, permissions: ['tabs'],
}));
await writeFile(resolve(extension, 'worker.js'), 'chrome.runtime.onInstalled.addListener(() => {});');
const port = Number(process.env.OPTIONPILOT_PREVIEW_PORT ?? 4178);
const server = await preview({ build: { outDir: process.env.OPTIONPILOT_BUILD_DIR ?? 'dist' },
  preview: { host: '127.0.0.1', port, strictPort: true } });
const base = 'http://127.0.0.1:' + port;
const edge = process.env.OPTIONPILOT_EDGE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const child = spawn(edge, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--disable-background-networking',
  '--remote-debugging-port=0', '--user-data-dir=' + profile,
  '--disable-extensions-except=' + extension, '--load-extension=' + extension, 'about:blank',
], { windowsHide: true, stdio: 'ignore' });
let spawnError;
child.once('error', error => { spawnError = error; });
const sockets = new Set();

async function until(check, message, timeout = 12000) {
  const deadline = Date.now() + timeout;
  let failure;
  do {
    if (spawnError) throw spawnError;
    try {
      const result = await check();
      if (result) return result;
    } catch (error) { failure = error; }
    await delay(80);
  } while (Date.now() < deadline);
  throw new Error(message, { cause: failure });
}

async function connect(url, reactToEvent = () => {}) {
  const socket = new WebSocket(url);
  sockets.add(socket);
  await new Promise((ready, reject) => {
    socket.addEventListener('open', ready, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let seq = 0;
  const pending = new Map();
  socket.addEventListener('close', () => {
    for (const request of pending.values()) request.reject(new Error('Edge CDP connection closed'));
    pending.clear();
  });
  socket.addEventListener('message', event => {
    const packet = JSON.parse(event.data);
    const request = pending.get(packet.id);
    if (request) {
      pending.delete(packet.id);
      if (packet.error) request.reject(new Error(packet.error.message));
      else request.ready(packet.result);
    } else reactToEvent(packet);
  });
  return (method, params = {}) => new Promise((ready, reject) => {
    const id = ++seq;
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Edge did not respond to ' + method));
    }, 20_000);
    pending.set(id, {
      ready: value => { clearTimeout(timeout); ready(value); },
      reject: error => { clearTimeout(timeout); reject(error); },
    });
    try { socket.send(JSON.stringify({ id, method, params })); }
    catch (error) { pending.get(id)?.reject(error); pending.delete(id); }
  });
}

try {
  const active = await until(() => readFile(resolve(profile, 'DevToolsActivePort'), 'utf8'), 'Edge did not start');
  const entry = 'http://127.0.0.1:' + Number(active.split(/\r?\n/)[0]) + '/json/list';
  const targets = async () => (await fetch(entry, { signal: AbortSignal.timeout(3000) })).json();
  const page = await until(async () => (await targets()).find(target => target.type === 'page'), 'Edge page target was unavailable');
  const errors = [];
  const externalRequests = [];
  let traceEvents = [];
  let traceComplete = false;
  const cdp = await connect(page.webSocketDebuggerUrl, packet => {
    if (packet.method === 'Runtime.exceptionThrown') {
      errors.push(packet.params.exceptionDetails.exception?.description ?? packet.params.exceptionDetails.text);
    }
    if (packet.method === 'Network.requestWillBeSent' && /^https?:/.test(packet.params.request.url)
      && !packet.params.request.url.startsWith(base + '/')) externalRequests.push(packet.params.request.url);
    if (packet.method === 'Tracing.dataCollected') traceEvents.push(...packet.params.value);
    if (packet.method === 'Tracing.tracingComplete') traceComplete = true;
  });

  const run = async (connection, expression) => {
    const result = await connection('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'Evaluation failed');
    return result.result.value;
  };
  const ev = expression => run(cdp, expression);
  const q = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const waitFor = expression => until(() => ev('Boolean(' + expression + ')'), 'Browser condition failed: ' + expression);
  const dimensions = (width, height, mobile = false, deviceScaleFactor = 1) =>
    cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
  const selectors = { outer: '.op-outer', price: '[data-window-zone="cards"][data-window-id="price"]', oi: '[data-window-zone="cards"][data-window-id="oi"]',
    funding: '[data-window-zone="cards"][data-window-id="funding"]', graph: '[data-window-zone="graphs"][data-window-id="price"]',
    dmi: '[data-window-zone="graphs"][data-window-id="indicator:dmi"]' };
  const dashboard = 'JSON.parse(localStorage.getItem("optionpilot.platform.dashboard.last.v2:bitcoin/overview"))';
  const primary = '[data-workspace-id="1a"]';
  const stored = '(' + dashboard + '?.workspaces["1a"] ?? null)';
  const tile = (grid, id) => (grid === 'information' ? dashboard + '.information' : stored + '.grids.' + grid)
    + '.items.find(item => item.id === ' + JSON.stringify(id) + ')';

  async function go(path, heading) {
    await cdp('Page.navigate', { url: base + path });
    await waitFor('document.querySelector("h1")?.textContent === ' + JSON.stringify(heading));
  }

  async function click(label, root = 'body') {
    const element = 'Array.from(' + q(root) + '.querySelectorAll("button")).find(node => (node.getAttribute("aria-label") || node.textContent.trim()) === ' + JSON.stringify(label) + ')';
    await waitFor(element);
    await ev(element + '.focus();' + element + '.click()');
  }

  async function setSelect(selector, value) {
    await ev('(() => { const node = ' + q(selector) + '; node.value = ' + JSON.stringify(value) + '; node.dispatchEvent(new Event("change",{bubbles:true})); })()');
  }

  async function setText(input, value) {
    await ev('(() => { const field = ' + input + '; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(field, '
      + JSON.stringify(String(value)) + '); field.dispatchEvent(new Event("input",{bubbles:true})); })()');
  }

  async function at(selector, x = 0.5, y = 0.5) {
    return ev('(() => { const r = ' + q(selector) + '.getBoundingClientRect(); return { x:r.x+r.width*' + x + ', y:r.y+r.height*' + y + ' }; })()');
  }

  const mouse = (type, point, down = false) => cdp('Input.dispatchMouseEvent', {
    type, ...point, buttons: down ? 1 : 0,
    ...(down || type !== 'mouseMoved' ? { button: 'left' } : {}),
    ...(type !== 'mouseMoved' ? { clickCount: 1 } : {}),
  });
  async function drag(from, to, inspect) {
    await mouse('mouseMoved', from);
    await mouse('mousePressed', from, true);
    await mouse('mouseMoved', to, true);
    if (inspect) await inspect();
    await mouse('mouseReleased', to);
  }

  async function escape() {
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  }

  async function reset() {
    if (await ev(q('dialog[aria-label="Items retained in overflow"]') + ' !== null')) await click('OK', 'dialog');
    await click('Dashboard templates', '.op-asset-title');
    await click('Browse all layouts', '.op-asset-title');
    await click('Reset current', 'dialog');
    if (await ev(q('dialog[aria-label="Save changes to the named layout?"]') + ' !== null')) {
      await click('Discard and switch', 'dialog[aria-label="Save changes to the named layout?"]');
    }
    await click('Close Dashboard templates', 'dialog');
    await delay(175);
    await ev(q('.op-workspace') + '.scrollTop = 0');
  }

  async function screenshot(name) {
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
    await writeFile(resolve(output, name + '.png'), Buffer.from(data, 'base64'));
  }

  async function assertFitted() {
    await waitFor(q('.op-primary') + '.dataset.fitted === "true"');
    await ev(q('.op-workspace') + '.scrollTop = 0');
    const bounds = await ev('(() => { const main = ' + q('.op-workspace') + '; const outer = ' + q(selectors.outer) + '; return { width: main.clientWidth, height: main.clientHeight, main: main.getBoundingClientRect().bottom, grid: outer.getBoundingClientRect().bottom, count: outer.querySelectorAll(":scope > .op-region").length }; })()');
    assert.equal(bounds.count, 3);
    assert.ok(bounds.grid > bounds.main - bounds.height, JSON.stringify(bounds));
    assert.ok(bounds.grid <= bounds.main + 1, JSON.stringify(bounds));
    return bounds;
  }

  async function assertCompactCards() {
    const readings = 'Array.from(document.querySelectorAll("[data-window-zone=cards] .op-tile-content"))';
    try { await waitFor(readings + '.every(node => node.scrollHeight <= node.clientHeight + 1)'); }
    catch (error) {
      const overflow = await ev(readings + '.filter(node => node.scrollHeight > node.clientHeight + 1).map(node => ({title:node.querySelector("h3").textContent,w:node.clientWidth,h:node.clientHeight,scroll:node.scrollHeight}))');
      throw new Error('Compact card overflow: ' + JSON.stringify(overflow), { cause: error });
    }
  }

  async function assertLayoutScopes() {
    for (const [selector, scope] of [['.op-asset-title', 'Dashboard'], [primary + ' .op-section-title', 'Workspace']]) {
      const chooser = selector + ' .op-layout-chooser';
      assert.equal(await ev(q(chooser + ' .op-layout-scope') + '?.textContent'), scope);
      assert.ok(await ev(q(chooser) + '?.title.includes("layouts")'));
      const bounds = await ev('(() => { const header = ' + q(selector) + '; const heading = header.getBoundingClientRect(); const button = '
        + q(chooser) + '.getBoundingClientRect(); const right = heading.right - parseFloat(getComputedStyle(header).paddingRight);'
        + 'return { fits: button.left >= heading.left && button.right <= heading.right, width: button.width,'
        + ' aligned: Math.abs(header.querySelector(":scope > .op-actions").getBoundingClientRect().right - right) <= 1 }; })()');
      assert.ok(bounds.fits && bounds.width > 0 && bounds.aligned, JSON.stringify(bounds));
    }
  }

  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await cdp('Network.enable');
  const lifecycleOnly = process.argv.includes('--lifecycle');
  const denseOnly = process.argv.includes('--dense-performance');
  if (process.argv.includes('--performance') || lifecycleOnly || denseOnly) {
    const trace = {
      async start() {
        traceEvents = [];
        traceComplete = false;
        await cdp('Tracing.start', { categories: 'devtools.timeline,blink.user_timing', transferMode: 'ReportEvents' });
      },
      async stop() {
        await cdp('Tracing.end');
        await until(() => traceComplete, 'Edge trace did not complete');
        return traceEvents;
      },
    };
    await profileWorkspace({ cdp, ev, q, waitFor, dimensions, go, click, mouse, at, escape, reset, output, base, trace, lifecycleOnly, denseOnly });
    assert.deepEqual(errors, []);
  } else if (process.argv.includes('--audit')) {
    await auditWorkspace({ cdp, ev, q, waitFor, dimensions, go, click, mouse, drag, at, reset, setSelect, output });
    assert.deepEqual(errors, []);
  } else {
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await dimensions(1024, 620);
  await go('/calculators', 'Calculators');
  const calculatorField = label => 'Array.from(document.querySelectorAll(".calculator-embedded .field")).find(field => field.firstElementChild?.textContent === '
    + JSON.stringify(label) + ').querySelector("input")';
  for (const [label, value] of Object.entries({
    'Low btc entry': 100, 'High btc entry': 100, 'Strike price': 50,
    'Low observed premium': 100, 'High observed premium': 100, 'USD/INR conversion rate': 2,
    'Low btc target': 130, 'High btc target': 130, 'Low btc stop': 80, 'High btc stop': 80,
    'Contract quantity': 1, 'BTC multiplier per contract': 1, 'Quantity increment': 1, 'Available capital': 1000, 'Risk budget': 10,
  })) {
    await setText(calculatorField(label), value);
  }
  const resultCards = 'Array.from(document.querySelectorAll(".calculator-embedded .result-card strong")).map(node => node.textContent)';
  await waitFor(resultCards + '.length === 4');
  const calculatorResults = await ev(resultCards);
  await setText(q('.scenario-name input'), 'Acceptance calculator plan');
  await click('Save scenario', '#saved-plans');
  await waitFor(q('#saved-plans .plan-list button'));
  const savedCalculator = 'localStorage.getItem("optionpilot.calculator.saved.v3")';
  const calculatorRecord = await ev(savedCalculator);
  assert.ok(calculatorRecord);

  if (!process.argv.includes('--1c')) {
  await go('/assets/bitcoin', 'Bitcoin Overview');
  await assertLayoutScopes();
  const smallDesktop = await assertFitted();
  await assertCompactCards();
  await waitFor(q(selectors.graph + ' .op-chart-canvas canvas'));
  assert.equal(await ev('getComputedStyle(' + q('.op-subhead') + ').backgroundColor'), 'rgb(123, 159, 245)');
  assert.equal(await ev('getComputedStyle(' + q('.op-primary > .op-section-title') + ').backgroundColor'), 'rgba(0, 0, 0, 0)');
  assert.ok(await ev('(' + q(selectors.graph + ' .op-chart-canvas') + ').clientWidth > 300'));
  await screenshot('desktop-1024x620');
  await dimensions(910, 625);
  await waitFor(q('.op-primary') + '.dataset.fitted === "false"');
  await click('Collapse sidebar');
  const collapsed = await assertFitted();
  await click('Expand sidebar');
  await waitFor(q('.op-primary') + '.dataset.fitted === "false"');
  await dimensions(1440, 850);
  await assertFitted();
  console.log('PASS measured desktop and sidebar layout', smallDesktop, collapsed);

  const cards = selectors.price;
  const initialPriceX = await ev(q(cards) + '.style.gridColumnStart');
  const initialOiX = await ev(q(selectors.oi) + '.style.gridColumnStart');
  await drag(await at(cards + ' h3', 0.25), await at(selectors.oi, 0.2, 0.35), async () => {
    await waitFor('document.querySelectorAll(".op-window-preview[data-valid=true]").length === 2');
    assert.equal(await ev(stored), null);
    await screenshot('occupied-target-preview');
  });
  await waitFor(tile('cards', 'price') + '.rect.x === ' + (Number(initialOiX) - 1));
  assert.equal(await ev(tile('cards', 'oi') + '.rect.x'), Number(initialPriceX) - 1);
  const before = await ev(stored);
  await delay(160);
  await drag(await at(cards + ' h3', 0.25), await at(selectors.funding, 0.2, 0.35), async () => {
    await waitFor(q('.op-window-preview[data-valid=true]'));
    await escape();
    await waitFor('!' + q('.op-window-preview'));
  });
  assert.deepEqual(await ev(stored), before);
  await click('Lock layout', primary);
  await drag(await at(cards + ' h3', 0.25), await at(selectors.funding, 0.45, 0.65));
  assert.deepEqual(await ev(stored + '.grids'), before.grids);
  assert.equal(await ev(q(cards + ' .op-resize') + ' === null'), true);
  // The attempt with a locked layout can leave a native text selection under the resize handle.
  await ev('getSelection()?.removeAllRanges()');
  await click('Unlock layout', primary);
  await waitFor(q(cards + ' > [data-edge=e]'));
  await drag(await at(cards + ' > [data-edge=e]'), await at(selectors.funding, 0.91, 0.5), async () => {
    await waitFor(q('.op-window-preview[data-target=true][data-valid=true]'));
  });
  await waitFor(tile('cards', 'price') + '.rect.w !== ' + before.grids.cards.items.find(item => item.id === 'price').rect.w);
  assert.deepEqual(await ev(stored + '.outer'), before.outer);
  if (await ev(q('dialog[aria-label="Items retained in overflow"]') + ' !== null')) await click('OK', 'dialog');
  console.log('PASS direct card swap, unpersisted preview, Escape, lock, edge resize and nested isolation');

  await delay(175);
  await drag(await at('[data-window-zone="outer"][data-window-id="cards"] .op-subhead h2'), await at('.op-outer', 0.19, 0.88));
  await waitFor(stored + '.outer.cards.y === 2 && ' + stored + '.outer.graphs.y === 0');
  await reset();
  await drag(await at('[data-window-zone="outer"][data-window-id="cards"] > [data-edge=se]'), await at('.op-outer', 0.97, 0.64));
  await waitFor(stored + '.outer.cards.w === 3 && ' + stored + '.outer.cards.h === 2');
  assert.equal(await ev('Object.keys(' + stored + '.outer).length'), 3);
  await reset();
  console.log('PASS unequal outer swap and corner resize with neighbour compaction');

  await drag(await at(selectors.funding + ' h3', 0.25), await at('[aria-label="Graphs"] > .op-inner', 0.24, 0.83));
  await waitFor(tile('graphs', 'funding') + '?.visible');
  assert.equal(await ev(tile('cards', 'funding') + '.visible'), true);
  await reset();

  await waitFor(q(selectors.graph + ' .op-chart-canvas canvas'));
  const priorChartRect = await ev(tile('graphs', 'price') + '.rect');
  await drag(await at(selectors.graph + ' .op-chart-canvas', 0.5, 0.2), await at(selectors.graph + ' .op-chart-canvas', 0.72, 0.2));
  assert.deepEqual(await ev(tile('graphs', 'price') + '.rect'), priorChartRect);
  await click('Search indicators for Bitcoin price');
  await click('Add graph for DMI (+DI, −DI, ADX)', 'dialog');
  await click('Close Indicators', 'dialog');
  await waitFor(q(selectors.dmi + ' .op-chart-canvas canvas'));
  await setSelect(selectors.dmi + ' select[aria-label$="chart timeframe"]', '4h');
  await waitFor(stored + '.charts["graphs:indicator:dmi"].timeframe === "4h"');
  const dmi = await at(selectors.dmi + ' h3');
  await drag(dmi, await at('[aria-label="Graphs"] > .op-inner', 0.2, 0.14));
  await waitFor(tile('graphs', 'indicator:dmi') + '.rect.y === 0');
  assert.equal(await ev(q(selectors.graph + ' select[aria-label$="chart timeframe"]') + '.value'), '1h');
  await cdp('Page.reload');
  await waitFor(q(selectors.dmi + ' select[aria-label$="chart timeframe"]') + '?.value === "4h"');
  assert.equal(await ev(tile('graphs', 'indicator:dmi') + '.rect.y'), 0);
  await click('Expand Bitcoin price chart', selectors.graph);
  await waitFor(q('dialog.op-chart-dialog .op-chart-canvas canvas'));
  await click('Close Bitcoin price chart', 'dialog.op-chart-dialog');
  await waitFor('document.activeElement?.getAttribute("aria-label") === "Expand Bitcoin price chart"');
  console.log('PASS isolated chart plotting, standalone DMI canvas, timeframe, graph swap and reload');

  const market = '[data-window-zone="markets"][data-window-id="eth"]';
  const marketTarget = '[data-window-zone="markets"][data-window-id="eth-btc"]';
  await drag(await at(market + ' .op-reading-value', 0.27), await at(marketTarget, 0.62, 0.53));
  await waitFor(stored + '.grids.markets.items[1].id === "eth"');
  await click('Markets settings', primary);
  await setSelect('dialog .op-presentation select', 'grid');
  await click('Close Markets settings', 'dialog');
  const firstMarketRect = await ev(tile('markets', 'eth-btc') + '.rect');
  const marketTracks = await ev('(() => { const node = ' + q(primary + ' [aria-label="Markets"] .op-inner') + '; const style = getComputedStyle(node); return { count: Number(node.dataset.columns), pitch: parseFloat(style.gridTemplateColumns) + parseFloat(style.columnGap) }; })()');
  const edge = firstMarketRect.x + firstMarketRect.w < marketTracks.count ? 'e' : 'w';
  const firstMarketEdge = await at(marketTarget + ' > [data-edge=' + edge + ']');
  const marketEnd = { x: firstMarketEdge.x + (edge === 'e' ? 1 : -1) * marketTracks.pitch, y: firstMarketEdge.y };
  await drag(firstMarketEdge, marketEnd);
  await waitFor(tile('markets', 'eth-btc') + '.rect.w > ' + firstMarketRect.w);
  if (await ev(q('dialog[aria-label="Items retained in overflow"]') + ' !== null')) await click('OK', 'dialog');

  await ev(q('.op-information') + '.scrollIntoView({block:"center"})');
  const panel = '[data-window-zone="information"][data-window-id="panel-0"]';
  const second = '[data-window-zone="information"][data-window-id="panel-1"]';
  await drag(await at(panel + ' h2'), await at(second, 0.5, 0.56));
  await waitFor(tile('information', 'panel-0') + '.rect.x === 1');
  console.log('PASS Markets list reorder, Markets grid resize and Workspace 2 swap');

  await reset();
  assert.equal(await ev('document.querySelectorAll("[data-workspace-id]").length'), 2);
  assert.equal(await ev(q('[data-workspace-id="1b"]') + '.querySelectorAll(".op-tile").length'), 0);
  const beforeFocus = await ev(stored + '.outer');
  const beforeFocusState = await ev('localStorage.getItem("optionpilot.platform.dashboard.last.v2:bitcoin/overview")');
  const normalGraph = q(primary + ' [aria-label="Graphs"] .op-inner');
  const normalCells = await ev(normalGraph + '.dataset.columns * ' + normalGraph + '.dataset.rows');
  const normalWidth = await ev(normalGraph + '.clientWidth');
  await click('Minimize markets', primary);
  await click('Maximize graphs', primary);
  const focused = q(primary + ' [aria-label="Graphs"] .op-inner');
  assert.equal(await ev(focused + '.dataset.columns * ' + focused + '.dataset.rows'), normalCells);
  assert.ok(await ev(focused + '.clientWidth') > normalWidth);
  assert.equal(await ev('localStorage.getItem("optionpilot.platform.dashboard.last.v2:bitcoin/overview")'), beforeFocusState);
  await click('Lock layout', primary);
  assert.equal(await ev(q(primary) + '.querySelectorAll(".op-resize").length'), 0);
  await click('Unlock layout', primary);
  await screenshot('focused-grid');
  await click('Restore markets', primary);
  assert.deepEqual(await ev(stored + '.outer'), beforeFocus);
  console.log('PASS two primary workspaces, empty 1B and temporary focus');

  await click('Graphs settings', primary);
  await setSelect('dialog select[aria-label="Graphs timeframe"]', '4h');
  await click('Close Graphs settings', 'dialog');
  await waitFor(q(selectors.graph + ' select[aria-label$="chart timeframe"]') + '?.value === "4h"');
  await setSelect(selectors.graph + ' select[aria-label$="chart timeframe"]', '1D');
  const viewport = 'Object.keys(localStorage).find(key => key.startsWith("optionpilot.platform.viewport.v1:") && key.endsWith(":price:1D"))';
  await waitFor(q(selectors.graph + ' .op-chart-canvas canvas'));
  await click('Zoom in', selectors.graph);
  await waitFor(viewport);
  const zoomed = await ev('localStorage.getItem(' + viewport + ')');
  await click('Pan earlier', selectors.graph);
  await waitFor('localStorage.getItem(' + viewport + ') !== ' + JSON.stringify(zoomed));
  const snapshot = await ev('JSON.parse(localStorage.getItem(' + viewport + '))');
  assert.ok(snapshot.logical.to > snapshot.logical.from);
  assert.equal(snapshot.followsLatest, false);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'globalThis.optionPilotWorkspaceDiagnostics = true' });
  await cdp('Page.reload');
  await waitFor(q(selectors.graph + ' select[aria-label$="chart timeframe"]') + '?.value === "1D"');
  const restores = 'performance.getEntriesByName("optionpilot:viewport-restored").filter(entry => entry.detail.scope.endsWith(":1a:graphs:price"))';
  await waitFor(restores + '.length >= 1');
  const restored = await ev(restores + '[0].detail.logical');
  assert.ok(Math.abs(restored.from - snapshot.logical.from) < 1 && Math.abs(restored.to - snapshot.logical.to) < 1, JSON.stringify({ restored, snapshot }));
  await click('Expand Bitcoin price chart', selectors.graph);
  await waitFor(q('dialog.op-chart-dialog .op-chart-canvas canvas'));
  await click('Close Bitcoin price chart', 'dialog.op-chart-dialog');
  assert.deepEqual(await ev('JSON.parse(localStorage.getItem(' + viewport + '))'), snapshot);
  await click('Graphs settings', primary);
  await click('Reset individual overrides for Graphs timeframe', 'dialog');
  await click('Close Graphs settings', 'dialog');
  await waitFor(q(selectors.graph + ' select[aria-label$="chart timeframe"]') + '?.value === "4h"');
  assert.equal(await ev(stored + '.grids.graphs.items[0].timeframeOverride'), null);
  console.log('PASS graph inheritance, individual interval, debounced viewport storage and refresh');

  await ev(q('.op-information') + '.scrollIntoView({block:"center"})');
  const panelTitle = await ev(q(panel) + '.getAttribute("aria-label")');
  await click(panelTitle + ' settings', panel);
  await click('Maximize', 'dialog');
  await waitFor('document.querySelectorAll(".op-information .op-tile").length === 1');
  assert.equal(await ev(q(panel) + '.style.gridColumn'), '1 / span 3');
  await click('Minimize ' + panelTitle, panel);
  await click('Restore ' + panelTitle, '.op-information');
  assert.notEqual(await ev(q(panel) + '.style.gridColumn'), '1 / span 3');
  await ev(q('.op-workspace') + '.scrollTop = 0');
  console.log('PASS Workspace 2 panel focus and restore');

  const other = '[data-workspace-id="1b"]';
  const position = 'dialog[open] .op-position-actions details:first-child';
  const size = 'dialog[open] .op-position-actions details:nth-child(2)';
  const highlight = position + ' .op-geometry-highlight';
  const settings = 'dialog[aria-label="Metric cards settings"]';
  await click('Metric cards settings', other);
  assert.equal(await ev(q(position) + '.open || ' + q(size) + '.open'), false);
  await ev(q(position + ' summary') + '.focus()');
  assert.equal(await ev('document.activeElement === ' + q(position + ' summary')), true);
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
  await waitFor(q(position) + '.open');
  await ev(q(size + ' summary') + '.click()');
  await waitFor(q(size) + '.open');
  assert.equal(await ev(q(position) + '.open'), true);
  assert.equal(await ev(q(highlight) + '.style.gridColumn'), '1 / span 2');
  await click('Decrease width', size);
  assert.equal(await ev(q(size + ' [aria-label="Decrease width"]') + '.disabled'), true);
  await click('Move right', position);
  await waitFor(q(highlight) + '.style.gridColumn === "2 / span 1"');
  assert.deepEqual(await ev(dashboard + '.workspaces["1b"].outer.cards'), { x: 1, y: 0, w: 1, h: 1 });
  await ev(q(position + ' summary') + '.click()');
  await waitFor('!' + q(position) + '.open');
  assert.equal(await ev(q(size) + '.open'), true);
  await ev(q(position + ' summary') + '.click()');
  await screenshot('acceptance-geometry-dark');
  await click('Close Metric cards settings', settings);
  await click('Graphs settings', other);
  assert.equal(await ev(q('dialog .op-geometry-feedback') + '.textContent'), '');
  await click('Close Graphs settings', 'dialog');
  await click('Lock layout', other);
  await click('Metric cards settings', other);
  assert.equal(await ev(q(position) + ' === null'), true);
  await click('Close Metric cards settings', settings);
  await click('Unlock layout', other);

  await click(panelTitle + ' settings', panel);
  await ev(q(position + ' summary') + '.click()');
  await ev(q(size + ' summary') + '.click()');
  await click('Increase width', size);
  assert.equal(await ev(tile('information', 'panel-0') + '.rect.w'), 2);
  assert.match(await ev(q(position + ' [role="img"]') + '.getAttribute("aria-label")'), /Size 2 × 1/);
  const beforeInvalid = await ev(dashboard);
  await click('Increase height', size);
  await waitFor(q('dialog .op-geometry-feedback') + '.textContent.includes("does not fit")');
  assert.deepEqual(await ev(dashboard), beforeInvalid);
  await click('Close ' + panelTitle + ' actions', 'dialog[open]');
  console.log('PASS geometry disclosures, live outer and Workspace 2 previews, validation and lock');

  const workspaceTemplateDialog = 'dialog[aria-label="Workspace templates"]';
  await click('Workspace templates', other);
  await click('Create new layout', other);
  await setText(q(workspaceTemplateDialog + ' input[maxlength="60"]'), 'Edge saved layout');
  await click('Save as', workspaceTemplateDialog);
  await waitFor(q(other + ' .op-layout-name') + '?.textContent.trim() === "Edge saved layout"');
  await click('Close Workspace templates', workspaceTemplateDialog);
  await click('Lock layout', other);
  const savedLayouts = 'JSON.parse(localStorage.getItem("optionpilot.platform.workspace.templates.v1"))';
  assert.equal(await ev(savedLayouts + '[0].config.locked'), false);
  await waitFor(q(other + ' [aria-label="Unsaved changes"]'));
  await click('Save workspace templates', other);
  await waitFor(savedLayouts + '[0].config.locked === true');
  assert.equal(await ev(stored + '.locked'), false);
  await click('Unlock layout', other);
  await click('Workspace templates', other);
  await click('Edge saved layout', other + ' .op-layout-menu');
  await click('Discard and switch', 'dialog[aria-label="Save changes to the named layout?"]');
  await waitFor(dashboard + '.workspaces["1b"].locked === true');

  const dashboardTemplateDialog = 'dialog[aria-label="Dashboard templates"]';
  await click('Dashboard templates', '.op-asset-title');
  await click('Create new layout', '.op-asset-title');
  await setText(q(dashboardTemplateDialog + ' input[maxlength="60"]'), 'Edge dashboard');
  await click('Save as', dashboardTemplateDialog);
  await click('Close Dashboard templates', dashboardTemplateDialog);
  await waitFor(q('.op-asset-title .op-layout-name') + '?.textContent.trim() === "Edge dashboard"');
  await click('Lock layout', primary);
  await click('Save dashboard templates', '.op-asset-title');
  await click('Unlock layout', primary);
  await click('Dashboard templates', '.op-asset-title');
  await click('Edge dashboard', '.op-asset-title .op-layout-menu');
  await click('Discard and switch', 'dialog[aria-label="Save changes to the named layout?"]');
  await waitFor(stored + '.locked');
  await click('Unlock layout', primary);
  console.log('PASS named dashboard and workspace saves, restores and scope identification');

  await dimensions(1280, 700);
  const browserTargets = await targets();
  const worker = browserTargets.find(target => target.type === 'service_worker' && target.url.endsWith('/worker.js'));
  if (worker) {
    const zoom = await connect(worker.webSocketDebuggerUrl);
    await run(zoom, '(async () => { const app = (await chrome.tabs.query({ url: "' + base + '/*" }))[0]; await chrome.tabs.setZoom(app.id, 1.25); return chrome.tabs.getZoom(app.id); })()');
    await waitFor('devicePixelRatio >= 1.24 && innerWidth < 1280');
    const measuredZoom = await assertFitted();
    await assertCompactCards();
    await assertLayoutScopes();
    assert.equal(await run(zoom, '(async () => chrome.tabs.getZoom((await chrome.tabs.query({url:"' + base + '/*"}))[0].id))()'), 1.25);
    await screenshot('zoom-125-percent');
    console.log('PASS native Edge 125% page zoom', measuredZoom);
    await run(zoom, '(async () => chrome.tabs.setZoom((await chrome.tabs.query({url:"' + base + '/*"}))[0].id, 1))()');
  } else {
    await dimensions(1024, 560, false, 1.25);
    const measuredZoom = await assertFitted();
    console.log('PASS 125% zoom-equivalent CSS viewport', measuredZoom);
  }

  await dimensions(768, 900);
  await waitFor('innerWidth === 768');
  assert.ok(await ev(q('.op-workspace') + '.scrollWidth <= ' + q('.op-workspace') + '.clientWidth'));
  await dimensions(360, 780, true);
  await waitFor('innerWidth === 360 && ' + q('.op-primary') + '.dataset.fitted === "false"');
  await assertLayoutScopes();
  assert.ok(await ev(q('.op-workspace') + '.scrollWidth <= ' + q('.op-workspace') + '.clientWidth'));
  const headers = 'Array.from(document.querySelectorAll(".op-entity-header"))';
  assert.deepEqual(await ev(headers + '.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => ({ title: node.querySelector("h2").textContent, width: node.clientWidth, scroll: node.scrollWidth }))'), []);
  await click('Metric cards settings', primary);
  await click('Search metric cards', 'dialog');
  await waitFor(q('dialog[aria-label="Metric cards"] .op-results button'));
  await click('Close Metric cards', 'dialog[aria-label="Metric cards"]');
  await screenshot('mobile-360x780');
  await go('/settings/appearance', 'Settings');
  await setSelect('#control-mode', 'light');
  await go('/assets/bitcoin', 'Bitcoin Overview');
  await waitFor(q('.op-shell') + '.dataset.opTheme === "light"');
  await assertLayoutScopes();
  const stackedOuter = await ev(stored + '.outer');
  const stackedHeader = primary + ' [data-window-zone="outer"][data-window-id="cards"] .op-subhead';
  await waitFor(q(primary) + '.dataset.fitted === "false"');
  await ev(q(stackedHeader) + '.focus()');
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowLeft', code: 'ArrowLeft', modifiers: 8, windowsVirtualKeyCode: 37 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowLeft', code: 'ArrowLeft', modifiers: 8, windowsVirtualKeyCode: 37 });
  assert.deepEqual(await ev(stored + '.outer'), stackedOuter);
  await click('Metric cards settings', primary);
  await ev(q(position + ' summary') + '.click()');
  await ev(q(size + ' summary') + '.click()');
  assert.equal(await ev(q(position) + '.open && ' + q(size) + '.open'), true);
  assert.ok(await ev(q(settings) + '.scrollWidth <= ' + q(settings) + '.clientWidth + 1'));
  await screenshot('acceptance-geometry-light-narrow');
  await click('Close Metric cards settings', settings);
  await go('/calculators', 'Calculators');
  assert.equal(await ev(savedCalculator), calculatorRecord);
  await setText(calculatorField('Contract quantity'), 2);
  await waitFor('JSON.stringify(' + resultCards + ') !== ' + JSON.stringify(JSON.stringify(calculatorResults)));
  await click('Acceptance calculator plan', '#saved-plans .plan-list');
  await waitFor(calculatorField('Contract quantity') + '.value === "1"');
  assert.deepEqual(await ev(resultCards), calculatorResults);
  assert.deepEqual(errors, []);
  console.log('PASS light and dark themes, tablet and mobile reflow, saved calculator results and zero uncaught browser errors');

  const priceChart = selectors.graph + ' .op-chart';
  const chartSettings = 'dialog[aria-label="Chart settings"]';
  const timeframeControl = selectors.graph + ' select[aria-label="Bitcoin price chart timeframe"]';
  const smaPeriod = chartSettings + ' input[aria-label="SMA overlay period"]';
  const modeControl = '#control-dataMode';
  await dimensions(1280, 800);
  await go('/assets/bitcoin', 'Bitcoin Overview');
  await waitFor(q(priceChart + '[data-study-source="normalized-synthetic"] canvas'));
  await setSelect(timeframeControl, '1h');
  await click('Chart settings for Bitcoin price', selectors.graph);
  for (const id of ['SMA', 'VWAP']) {
    const checkbox = 'Array.from(' + q(chartSettings) + '.querySelectorAll("label")).find(label => label.textContent.trim() === '
      + JSON.stringify(id) + ')?.querySelector("input[type=checkbox]")';
    await waitFor(checkbox);
    await ev('if (!(' + checkbox + ').checked) (' + checkbox + ').click()');
  }
  await waitFor(q(smaPeriod));
  await setText(q(smaPeriod), 15);
  await waitFor(stored + '.charts["graphs:price"].overlays.find(overlay => overlay.id === "SMA")?.period === 15');
  await waitFor(q(chartSettings) + '.textContent.includes("Candle VWAP (HLC3 approximation, UTC day)")');
  await click('Close Chart settings', chartSettings);
  await setSelect(timeframeControl, '1D');
  await waitFor(q(timeframeControl) + '.value === "1D"');
  await cdp('Page.reload');
  await waitFor(q(timeframeControl) + '?.value === "1D"');
  await click('Chart settings for Bitcoin price', selectors.graph);
  await waitFor(q(smaPeriod) + '?.value === "15"');
  await waitFor(q(chartSettings) + '.textContent.includes("Unavailable for this timeframe.")');
  await click('Close Chart settings', chartSettings);

  await go('/settings', 'Settings');
  await setSelect(modeControl, 'empty');
  await waitFor('JSON.parse(localStorage.getItem("optionpilot.platform.preferences")).general.dataMode === "empty"');
  await dimensions(360, 780, true);
  await go('/assets/bitcoin', 'Bitcoin Overview');
  await waitFor(q(priceChart + ' .op-chart-empty'));
  assert.equal(await ev(q(priceChart + ' canvas') + ' === null'), true);
  assert.ok(await ev(q(selectors.price) + '.textContent.includes("Unavailable")'));
  await go('/settings', 'Settings');
  await setSelect(modeControl, 'demo');
  await waitFor('JSON.parse(localStorage.getItem("optionpilot.platform.preferences")).general.dataMode === "demo"');
  await go('/assets/bitcoin', 'Bitcoin Overview');
  await waitFor(q(priceChart + '[data-study-source="normalized-synthetic"] canvas'));
  assert.deepEqual(errors, []);
  assert.deepEqual(externalRequests, []);
  console.log('PASS calculated overlays, persisted SMA period, daily VWAP unavailable, 360px Demo/Empty isolation and zero external page requests');
  }

  await dimensions(1280, 800);
  await go('/assets/bitcoin', 'Bitcoin Overview');
  await reset();
  const original = await ev(dashboard);
  await click('Lock layout', primary);
  const working = await ev(dashboard);
  await click('Dashboard templates', '.op-asset-title');
  await click('Analytical Terminal', '.op-asset-title');
  const terminalConfirm = 'dialog[aria-label="Replace the current working dashboard?"], dialog[aria-label="Save changes to the named layout?"]';
  await click('Cancel', terminalConfirm);
  assert.deepEqual(await ev(dashboard), working);
  await click('Analytical Terminal', '.op-asset-title');
  await click('Discard and switch', terminalConfirm);
  const table = primary + ' [data-window-id="cards"] .op-table';
  try { await waitFor(q(table + ' table')); }
  catch (error) {
    throw new Error(JSON.stringify(await ev('({ presentation: ' + stored + '?.grids.cards.presentation, '
      + 'section: ' + q(primary + ' [data-window-id="cards"]') + '?.innerText, '
      + 'dialog: document.querySelector("dialog[open]")?.innerText, '
      + 'status: Array.from(document.querySelectorAll("[role=status]")).map(node => node.textContent).filter(Boolean) })')), { cause: error });
  }
  assert.equal(await ev(stored + '.grids.cards.presentation'), 'table');
  const openInterest = 'Array.from(' + q(table) + '.querySelectorAll("tbody tr")).find(row => row.textContent.includes("Open interest"))';
  assert.ok(await ev(openInterest + '.querySelector("td").textContent.trim().endsWith(" Cr")'));
  assert.ok(await ev(openInterest + '.querySelector("td").title.endsWith(" USD")'));
  const tableItems = await ev(stored + '.grids.cards.items');
  await click('Value', table);
  await waitFor(q(table + ' th[aria-sort=ascending]'));
  assert.deepEqual(await ev(stored + '.grids.cards.items'), tableItems);
  await ev(q(table + ' summary') + '.click()');
  await ev('Array.from(' + q(table) + '.querySelectorAll("label")).find(node => node.textContent.trim() === "Source").querySelector("input").click()');
  await waitFor(stored + '.grids.cards.table.columns.includes("source")');
  await ev(q(table + ' summary') + '.click()');
  await cdp('Page.reload');
  await waitFor(q(table + ' table'));
  assert.equal(await ev(stored + '.grids.cards.table.columns.includes("source")'), true);
  assert.deepEqual(await ev(dashboard + '.workspaces["1b"]'), original.workspaces['1b']);
  const firstRow = await ev(q(table + ' tbody tr:first-child td:last-child button') + '.getAttribute("aria-label")');
  await click(firstRow, table);
  await click('Move item later', 'dialog');
  assert.deepEqual(await ev(stored + '.grids.cards.items.map(item => item.id)'), [
    tableItems[1].id, tableItems[0].id, ...tableItems.slice(2).map(item => item.id),
  ]);
  await click(firstRow, table);
  await click('Move item earlier', 'dialog');
  const cardsPanel = primary + ' [data-window-zone="outer"][data-window-id="cards"]';
  for (const presentation of ['list', 'strip', 'grid', 'table']) {
    await click('Metric cards settings', cardsPanel);
    await setSelect('dialog .op-presentation select', presentation);
    await click('Close Metric cards settings', 'dialog');
    assert.equal(await ev(stored + '.grids.cards.presentation'), presentation);
    if (presentation === 'list' || presentation === 'strip') {
      const selector = q(cardsPanel + ' .op-inner');
      const normal = await ev(selector + '.clientWidth');
      await click('Maximize metric cards', primary);
      await waitFor(selector + '.dataset.focused === "true"');
      assert.ok(await ev(selector + '.clientWidth') > normal);
      await click('Restore metric cards', primary);
    }
    assert.deepEqual(await ev(stored + '.grids.cards.items'), tableItems);
  }
  await screenshot('after-terminal');
  await click('Maximize metric cards', primary);
  await waitFor(q(primary) + '.dataset.focusMode === "cards"');
  assert.equal(await ev(q('.op-footer-compact') + '.getBoundingClientRect().height'), 0);
  await ev(q('.op-topbar [href="/settings"]') + '.click()');
  await waitFor(q('.op-settings-content h1'));
  assert.equal(await ev(q(primary) + '.dataset.focusMode'), 'cards');
  await ev(q('.op-settings-back') + '.click()');
  await waitFor(q(primary) + '.dataset.focusMode === "cards"');
  await click('Restore metric cards', primary);

  await waitFor(q(selectors.graph + ' canvas'));
  await ev('globalThis.optionPilotWorkspaceDiagnostics = true; performance.clearMarks();');
  await ev(q('.op-topbar [href="/settings"]') + '.click()');
  await waitFor(q('.op-settings-nav [href="/settings/appearance"]'));
  await ev(q('.op-settings-nav [href="/settings/appearance"]') + '.click()');
  await waitFor(q('#control-scale'));
  await setText(q('#control-scale'), 125);
  await waitFor('JSON.parse(localStorage.getItem("optionpilot.platform.preferences")).appearance.scale === 125');
  await ev(q('.op-settings-back') + '.click()');
  await waitFor(q(selectors.graph + ' canvas'));
  assert.equal(await ev('performance.getEntriesByName("optionpilot:chart-mounted").length'), 0);
  assert.equal(await ev('getComputedStyle(' + q(selectors.graph + ' .op-chart-canvas') + ').fontSize'), '15px');
  await go('/settings/appearance', 'Settings');
  await setSelect('#control-heading', 'inter');
  await setSelect('#control-preset', 'royal-dark');
  await waitFor(q('.op-shell') + '.dataset.opTheme === "dark"');
  assert.equal(await ev(q('#control-heading') + '.value'), 'inter');
  assert.ok(await ev('getComputedStyle(' + q('.op-settings-content h1') + ').fontFamily.includes("Inter Variable")'));
  await setSelect('#control-heading', 'preset');
  await waitFor('getComputedStyle(' + q('.op-settings-content h1') + ').fontFamily.includes("Bodoni Moda Variable")');
  await setSelect('#control-density', 'compact');
  await waitFor(q('.op-shell') + '.dataset.density === "compact"');
  await setSelect('#control-motion', 'on');
  await waitFor(q('.op-shell') + '.dataset.reducedMotion === "true"');
  await setText(q('#control-scale'), 125);
  await waitFor(q('#control-scale') + '.value === "125"');
  await screenshot('after-settings');
  await setText(q('#control-scale'), 85);
  await waitFor(q('#control-scale') + '.value === "85"');
  await click('Reset appearance', '.op-settings-content');
  assert.equal(await ev(q('.op-shell') + '.dataset.density'), 'standard');

  await go('/settings/general', 'Settings');
  await setSelect('#control-timezone', 'UTC');
  await setSelect('#control-numberStyle', 'international');
  await setSelect('#control-timeframe', '4h');
  await setSelect('#control-asset', 'bitcoin');
  await setSelect('#control-startup', 'preferred');
  await go('/academy', 'Academy');
  await go('/', 'Bitcoin Overview');
  await waitFor('location.pathname === "/assets/bitcoin"');
  await waitFor(q(selectors.graph + ' .op-chart-meta') + '.textContent.includes("UTC")');
  assert.ok(await ev(openInterest + '.querySelector("td").textContent.trim().endsWith("B")'));
  const secondary = '[data-workspace-id="1b"]';
  await click('Search graphs', secondary);
  await click('Add graph for Bitcoin price', 'dialog[aria-label="Graphs"]');
  await waitFor(dashboard + '.workspaces["1b"].grids.graphs.items.some(item => item.definitionId === "price" && item.timeframeOverride === "4h")');
  await click('Close Graphs', 'dialog[aria-label="Graphs"]');
  await go('/settings/general', 'Settings');
  await setSelect('#control-startup', 'markets');
  for (const [locale, heading, term, timezone, face, script, academy, login] of [
    ['hi', 'सेटिंग्स', 'समय क्षेत्र', 'प्रदर्शन समय क्षेत्र', 'Noto Sans Devanagari Variable', 'कार्यस्थल', 'अकादमी', 'OptionPilot में साइन इन करें'],
    ['mr', 'सेटिंग्ज', 'वेळ विभाग', 'प्रदर्शनाचा वेळ विभाग', 'Noto Sans Devanagari Variable', 'कार्यस्थान', 'अकादमी', 'OptionPilot मध्ये साइन इन करा'],
    ['pa-IN', 'ਸੈਟਿੰਗਾਂ', 'ਸਮਾਂ ਖੇਤਰ', 'ਦਿਖਾਉਣ ਦਾ ਸਮਾਂ ਖੇਤਰ', 'Noto Sans Gurmukhi Variable', 'ਵਰਕਸਪੇਸ', 'ਅਕੈਡਮੀ', 'OptionPilot ਵਿੱਚ ਸਾਈਨ ਇਨ ਕਰੋ'],
    ['en', 'Settings', 'Time zone', 'Display timezone', 'Inter Variable', 'Settings', 'Academy', 'Sign in to OptionPilot'],
  ]) {
    await dimensions(360, 780, true);
    await setSelect('#control-language', locale);
    await waitFor('document.documentElement.lang === ' + JSON.stringify(locale));
    assert.equal(await ev(q('.op-settings-content h1') + '.textContent'), heading);
    assert.ok(await ev('document.fonts.load(' + JSON.stringify('700 18px "' + face + '"') + ', ' + JSON.stringify(script) + ').then(faces => faces.length)'));
    await setText(q('.op-settings-search input'), term);
    await click(timezone, '.op-settings-content');
    await waitFor('location.hash === "#setting-timezone"');
    await waitFor('document.activeElement.id === "setting-timezone"');
    assert.ok(await ev(q('.op-settings-view') + '.scrollWidth <= ' + q('.op-settings-view') + '.clientWidth + 1'));
    if (locale === 'pa-IN') {
      await cdp('Page.reload');
      await waitFor('document.documentElement.lang === "pa-IN"');
      await screenshot('after-settings-punjabi');
    }
    await go('/academy', academy);
    await go('/login', login);
    await go('/settings/general', heading);
  }
  await go('/settings/account', 'Settings');
  await setText(q('.op-setting-row input[maxlength="60"]'), 'Demo analyst');
  await setText(q('.op-setting-row input[maxlength="32"]'), 'demo-analyst');
  await ev(`(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 24;
    const context = canvas.getContext('2d');
    context.fillStyle = '#305094';
    context.fillRect(0, 0, 24, 24);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], 'fixture.png', { type: 'image/png' }));
    const field = ${q('#profile-avatar')};
    field.files = transfer.files;
    field.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await waitFor(q('.op-settings-content .op-avatar img'));
  await click('Save profile', '.op-settings-content');
  const localProfile = 'JSON.parse(localStorage.getItem("optionpilot.platform.profile.v1"))';
  await waitFor(localProfile + '?.name === "Demo analyst"');
  assert.equal(await ev(localProfile + '.handle'), 'demo-analyst');
  assert.match(await ev(localProfile + '.avatar'), /^data:image\/(webp|png);base64,/);
  await go('/alerts', 'Notifications');
  await waitFor(q('.op-notifications') + '.textContent.includes("Local profile saved.")');
  await waitFor(q('.op-topbar .op-profile-link img'));
  await click('Mark all as read', '.op-notifications');
  assert.ok(await ev('JSON.parse(localStorage.getItem("optionpilot.platform.notifications.v1")).every(item => item.read)'));
  await go('/settings/data', 'Settings');
  const prefs = 'localStorage.getItem("optionpilot.platform.preferences")';
  const priorPreferences = await ev(prefs);
  const transferPrefs = scale => ev(`(() => {
    const settings = JSON.parse(${prefs});
    settings.appearance.scale = ${scale};
    const transfer = new DataTransfer();
    transfer.items.add(new File([JSON.stringify(settings)], 'preferences.json', { type: 'application/json' }));
    const field = ${q('.op-settings-content input[type=file]')};
    field.files = transfer.files;
    field.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await transferPrefs(103);
  await waitFor(q('.op-settings-content') + '.textContent.includes("unsupported version")');
  assert.equal(await ev(prefs), priorPreferences);
  await transferPrefs(110);
  await click('Cancel', 'dialog[aria-label="Review preference import"]');
  assert.equal(await ev(prefs), priorPreferences);
  await transferPrefs(110);
  await click('Apply import', 'dialog[aria-label="Review preference import"]');
  await waitFor('JSON.parse(' + prefs + ').appearance.scale === 110');
  await ev('window.confirm = () => true');
  await click('Reset preferences', '.op-settings-content');
  assert.equal(await ev(savedCalculator), calculatorRecord);
  assert.deepEqual(await ev(stored + '.grids.cards.items'), tableItems);
  assert.equal(await ev(localProfile + '.name'), 'Demo analyst');
  await go('/settings/account', 'Settings');
  const resetPreferenceRecord = await ev(prefs);
  await ev('window.confirm = () => true');
  await click('Reset profile', '.op-settings-content');
  assert.equal(await ev(localProfile), null);
  assert.equal(await ev(prefs), resetPreferenceRecord);
  assert.equal(await ev(savedCalculator), calculatorRecord);
  await go('/academy/vwap', 'Academy');
  assert.ok(await ev(q('.op-academy') + '.textContent.includes("Draft article · English")'));
  await go('/login', 'Sign in to OptionPilot');
  assert.equal(await ev(q('.op-account-preview input, .op-account-preview form') + ' === null'), true);
  await ev(q('.op-continue') + '.click()');
  await waitFor(q('.op-workspace h1') + '.textContent === "Markets"');
  await go('/register', 'Create an OptionPilot account');
  await screenshot('after-register');
  assert.deepEqual(errors, []);
  assert.deepEqual(externalRequests, []);
  console.log('PASS terminal and table persistence, focus restoration across settings, four scripts, profile and notifications, scoped reset, Academy and guest account preview');
  }
} finally {
  for (const socket of sockets) socket.close();
  child.kill();
  server.httpServer.closeAllConnections();
  await new Promise(done => server.httpServer.close(done));
}
