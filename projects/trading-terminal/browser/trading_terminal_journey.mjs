// Real controls, two isolated browsers, actual downloads. The only permitted network origin is an ephemeral paper server.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
const root = process.argv[2]
  ? pathToFileURL(resolve(process.argv[2], 'projects') + '/')
  : new URL('../../', import.meta.url);
const { handler } = await import(
  new URL('trading-terminal/trading_terminal_server.mjs', root)
);
const { DeskStore } = await import(
  new URL('free-demo-account/demo_account_store.mjs', root)
);
const dir = await mkdtemp(join(tmpdir(), 'th-browser-'));
const db = new DeskStore(join(dir, 'scratch.sqlite')),
  server = createServer(handler(db));
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port,
  issues = [],
  responses = [];
let browser,
  stage = 'startup';
async function device(width = 1280) {
  const ctx = await browser.newContext({
    viewport: { width, height: 850 },
    acceptDownloads: true,
    reducedMotion: 'reduce',
  });
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.protocol === 'blob:' || u.protocol === 'data:') return route.continue();
    if (u.origin !== base || u.href.includes('th_')) {
      issues.push('Unexpected external request or private key in request URL');
      return route.abort();
    }
    return route.continue();
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400) responses.push([r.status(), new URL(r.url()).pathname]);
  });
  return p;
}
const at = (p, path) => p.goto(base + path),
  wait = (p, sel, text) =>
    p.locator(sel).filter({ hasText: text }).first().waitFor({ state: 'attached' });
const click = (p, sel) => p.locator(sel).click();
const select = (p, sel, value) => p.locator(sel).selectOption(value);
const type = (p, sel, v) => p.locator(sel).fill(v);
const enter = (p, desk) => click(p, `nav a[href="/${desk}/"]`);
const csv = async (p, sel, name) => {
  const [d] = await Promise.all([p.waitForEvent('download'), click(p, sel)]);
  assert.equal(d.suggestedFilename(), name);
  return readFile(await d.path(), 'utf8');
};
async function confirm(p) {
  await click(p, '#review');
  await p.locator('#confirm[open]').waitFor();
  await click(p, '#place');
  await p.locator('#confirm').waitFor({ state: 'hidden' });
}
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--disable-gpu', '--disable-dev-shm-usage'],
  });
  const p = await device();
  stage = 'guest replay';
  await at(p, '/trading-terminal/?symbol=NOPE');
  await p.locator('#chart svg').waitFor();
  await wait(p, '#symbol', 'VYRA');
  await click(p, '#guest-settings');
  await select(p, '#guest-scene', 'rebound');
  await select(p, '#guest-start', '373');
  await click(p, '#guest-go');
  await wait(p, '#sim-clock', '15:28');
  await click(p, '#step');
  await wait(p, '#sim-clock', '15:29');
  assert.ok(await p.locator('#play').isDisabled());
  await click(p, '#guest-settings');
  await select(p, '#guest-start', '0');
  await click(p, '#guest-go');
  await wait(p, '#sim-clock', '09:15');
  await click(p, '#play');
  await wait(p, '#sim-clock', '09:16');
  await click(p, '#play');
  assert.equal(await p.locator('#play').getAttribute('aria-pressed'), 'false');
  stage = 'create account';
  await enter(p, 'free-demo-account');
  await click(p, '#create');
  await type(p, '#alias', 'Fixture Pilot');
  await select(p, '#scenario', 'rotation');
  await click(p, '#access-submit');
  await wait(p, '#owner', 'Fixture Pilot');
  await click(p, '#reveal');
  const key = await p.locator('#private-key').inputValue();
  assert.ok(/^th_[\w-]{43}$/.test(key), 'issued demo key');
  await click(p, '#reveal');
  assert.ok(!(await p.locator('#private-key').inputValue()), 'hidden key field scrubbed');
  assert.equal(await p.evaluate(() => localStorage.length), 0);
  stage = 'screener and alert';
  await enter(p, 'stock-market');
  await wait(p, '#sim-clock', '10:49');
  await click(p, '[data-sector="Technology"]');
  assert.equal(await p.locator('#screen tbody tr').count(), 2);
  await select(p, '#filter-sector', 'All sectors');
  await type(p, '#search', 'freight');
  assert.equal(await p.locator('#screen tbody tr').count(), 1);
  await click(p, '[data-inspect="OMBR"]');
  await wait(p, '#line-symbol', 'OMBR');
  await click(p, '[data-star="OMBR"]');
  await p.locator('[data-star="OMBR"][aria-pressed=true]').waitFor();
  await type(p, '#search', '');
  await click(p, '#only-watch');
  assert.equal(await p.locator('#screen tbody tr').count(), 4);
  await select(p, '#sort', 'lag');
  await click(p, '[data-inspect="VYRA"]');
  await wait(p, '#line-symbol', 'VYRA');
  await select(p, '#direction', 'below');
  await type(p, '#target', '1334.50');
  await click(p, '#arm');
  await wait(p, '#alerts', 'Armed');
  await click(p, '#screen a[href="/trading-terminal/?symbol=VYRA"]');
  await p.locator('#chart svg').waitFor();
  await click(p, '[data-frame="5"]');
  await p.locator('#chart svg[aria-label*="5-minute"]').waitFor();
  await p.locator('#chart').press('Home');
  await wait(p, '#ohlc', '09:15');
  await p.locator('#chart').press('ArrowRight');
  await wait(p, '#ohlc', '09:20');
  await click(p, '#vwap');
  assert.equal(await p.locator('#chart .vwap-line').count(), 0);
  await click(p, '#vwap');
  await click(p, '[data-frame="1"]');
  stage = 'second device and stale ticket';
  const b = await device(390);
  await at(b, '/free-demo-account/');
  await click(b, '#connect');
  await type(b, '#reconnect-key', key);
  await click(b, '#access-submit');
  await wait(b, '#owner', 'Fixture Pilot');
  await enter(b, 'trading-terminal');
  await b.locator('#chart svg').waitFor();
  await click(b, '#review');
  await b.locator('#confirm[open]').waitFor();
  await confirm(p);
  await wait(p, '#blotter', 'Filled');
  await click(b, '#place');
  await wait(b, '#flash', 'another tab');
  await wait(b, '#orders-count', '1');
  await click(b, '[data-tab="positions"]');
  await wait(b, '#blotter', 'VYRA');
  const quantities = await b.locator('#blotter tbody tr td').allTextContents();
  assert.deepEqual(quantities.slice(0, 3), ['VYRA', '10', '10']);
  stage = 'round trip and cancellation';
  await select(p, '#jump', '5');
  await click(p, '#step');
  await wait(p, '#sim-clock', '10:54');
  await click(p, '#sell');
  await confirm(p);
  await wait(p, '#fills-count', '2');
  await click(p, '#buy');
  await select(p, '#kind', 'limit');
  await type(p, '#qty', '3');
  await type(p, '#limit', '0.05');
  await confirm(p);
  await wait(p, '#blotter', 'Working');
  await click(p, '[data-cancel="3"]');
  await wait(p, '#blotter', 'Cancelled');
  await enter(p, 'stock-market');
  await wait(p, '#alerts', 'Triggered');
  await wait(p, '#alerts', '10:51 · ₹1,333.55');
  await enter(p, 'free-demo-account');
  await wait(p, '#debrief', '-₹6.50');
  await wait(p, '#drill-count', '2 / 3');
  const trades = await csv(p, '#download', 'tapehouse-fills.csv');
  assert.equal(
    trades,
    'Fill,Order,Time IST,Symbol,Side,Shares,Price INR,Fee INR,Realised INR\r\n1,1,10:49,VYRA,buy,10,1335.45,1.00,0.00\r\n2,2,10:54,VYRA,sell,10,1335.00,1.00,-6.50\r\n',
  );
  stage = 'finance draft, save, persistence and CSV';
  await enter(p, 'finance');
  await wait(p, '#metrics', '4,51,000');
  await type(p, '#cut', '30000');
  await wait(p, '#plan-error', 'last valid');
  assert.ok(
    (await p.locator('#save').isDisabled()) && (await p.locator('#csv').isDisabled()),
  );
  await type(p, '#cut', '7000');
  await wait(p, '#metrics', '4,63,000');
  await click(p, '#save');
  await wait(p, '#flash', 'Plan saved');
  const plan = await csv(p, '#csv', 'tapehouse-cash-flow.csv');
  assert.equal(
    plan.trim().split('\r\n').at(-1),
    '12,0.00,17000.00,24000.00,379000.00,463000.00,200000.00',
  );
  await click(p, '#seed');
  assert.equal(await p.locator('#opening').inputValue(), '999993.50');
  await p.reload();
  await wait(p, '#saved-note', 'This desk has a saved plan');
  assert.equal(await p.locator('#cut').inputValue(), '7000.00');
  assert.equal(await p.locator('#opening').inputValue(), '240000.00');
  stage = 'mobile layouts';
  for (const width of [320, 390, 820, 1280]) {
    await p.setViewportSize({ width, height: 800 });
    for (const [slug, ready] of [
      ['finance', '#ledger tr'],
      ['stock-market', '#map .tile'],
      ['trading-terminal', '#chart svg'],
      ['free-demo-account', '#debrief .alloc-row'],
    ]) {
      await enter(p, slug);
      await p.locator(ready).first().waitFor();
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      assert.ok(overflow <= 1, `${slug} overflows viewport ${width} by ${overflow}px`);
    }
  }
  stage = 'reset, sign-out and reconnect';
  await click(p, '#reset-open');
  await type(p, '#reset-word', 'RESE');
  assert.ok(await p.locator('#reset').isDisabled());
  await click(p, '#reset-close');
  assert.ok(!(await p.locator('#download').isDisabled()));
  await click(p, '#reset-open');
  await select(p, '#new-scene', 'rebound');
  await type(p, '#reset-word', 'RESET');
  await click(p, '#reset');
  await wait(p, '#journal', 'No fills yet');
  await wait(p, '#drill-count', '0 / 3');
  await enter(p, 'stock-market');
  await wait(p, '#alerts', 'No alerts');
  await p.locator('[data-star="OMBR"][aria-pressed=true]').waitFor();
  await enter(p, 'finance');
  await wait(p, '#saved-note', 'This desk has a saved plan');
  assert.equal(await p.locator('#cut').inputValue(), '7000.00');
  await enter(p, 'free-demo-account');
  await click(p, '#logout');
  await p.locator('#guest').waitFor();
  await p.reload();
  await p.locator('#create').waitFor();
  await click(p, '#connect');
  await type(p, '#reconnect-key', key);
  await click(p, '#access-submit');
  await wait(p, '#owner', 'Fixture Pilot');
  await wait(p, '#account-state', 'Late recovery');
  stage = 'storage-blocked recovery';
  const fresh = await device(320);
  await fresh.addInitScript(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException('Storage disabled', 'SecurityError');
    };
  });
  await at(fresh, '/trading-terminal/');
  await fresh.locator('#chart svg').waitFor();
  await click(fresh, '#review');
  await click(fresh, '#access-submit');
  await fresh.locator('#key-fallback[open]').waitFor();
  assert.equal(await fresh.locator('#fallback-key').getAttribute('type'), 'password');
  await click(fresh, '#fallback-reveal');
  assert.ok((await fresh.locator('#fallback-key').inputValue()).startsWith('th_'));
  await click(fresh, '#fallback-close');
  assert.ok(
    !(await fresh.locator('#fallback-key').inputValue()),
    'fallback field scrubbed',
  );
  assert.equal(await fresh.locator('#orders-count').textContent(), '0');
  assert.deepEqual(issues, []);
  assert.deepEqual(responses, [
    [400, '/api/view'],
    [409, '/api/change'],
  ]);
  console.log(
    'Tapehouse journey passed: four routes, two connected devices plus an isolated storage-blocked guest, exact fills and plan CSVs, 16 responsive layouts, no external requests or browser errors.',
  );
} catch (e) {
  console.error('Tapehouse browser stage: ' + stage);
  if (process.env.GITHUB_ACTIONS === 'true') {
    const line = String(e.stack ?? '').match(/trading_terminal_journey\.mjs:(\d+):/);
    console.error(
      `::error file=projects/trading-terminal/browser/trading_terminal_journey.mjs,line=${line?.[1] ?? 1}::Tapehouse browser journey failed during ${stage}.`,
    );
  }
  throw e;
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  db.close();
  await rm(dir, { recursive: true, force: true });
}
