import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
if (!process.argv[2]) throw Error('Pass the extracted Tapehouse kit');
const kit = resolve(process.argv[2]),
  { handler } = await import(
    pathToFileURL(join(kit, 'projects/trading-terminal/trading_terminal_server.mjs'))
  );
const server = createServer(handler(null));
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port,
  issues = [],
  writes = [];
let browser,
  stage = 'launch';
const see = (p, s, text) => p.locator(s).filter({ hasText: text }).first().waitFor();
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--disable-gpu', '--disable-dev-shm-usage'],
  });
  const ctx = await browser.newContext({
      viewport: { width: 1280, height: 820 },
      acceptDownloads: true,
    }),
    p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('request', (r) => {
    if (r.url().startsWith('blob:')) return;
    const u = new URL(r.url());
    if (u.origin !== base || r.headers()['x-tapehouse-key'])
      issues.push('External origin or account header');
    if (r.method() === 'POST') writes.push(u.pathname);
  });
  stage = 'debt comparison';
  await p.goto(base + '/finance/');
  await p.locator('a[href="/labs/?case=D-0001"]').click();
  await see(p, '#state', 'Verified reference');
  const original = await p.locator('#metrics').innerText();
  await p.locator('[data-input=extra]').fill('12000');
  await p.locator('#apply').click();
  await see(p, '#badge', 'What if');
  assert.notEqual(await p.locator('#metrics').innerText(), original);
  await p.locator('#curve').press('ArrowLeft');
  assert.ok((await p.locator('#reading').innerText()).includes('Rate-first'));
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('#csv').click()]);
  assert.equal(d.suggestedFilename(), 'D-0001-what-if.csv');
  assert.match(await readFile(await d.path(), 'utf8'), /Rate-first interest/);
  await p.locator('#reset').click();
  await see(p, '#state', 'Verified reference');
  assert.equal(await p.locator('#metrics').innerText(), original);
  await p.locator('#case-id').fill('D-0840');
  await p.locator('#case-id').press('Enter');
  await see(p, '#topic', 'D-0840');
  assert.ok(await p.locator('#next').isDisabled());
  await p.setViewportSize({ width: 320, height: 780 });
  assert.ok(
    await p.evaluate(
      () =>
        document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
    '320px debt lab',
  );
  await p.goto(base + '/labs/?case=NOPE');
  await see(p, '#message', 'Unknown link');
  await see(p, '#topic', 'D-0001');
  stage = 'drawdown witnesses';
  await p.goto(base + '/stock-market/');
  await p.locator('a[href="/labs/?case=P-0001"]').click();
  await see(p, '#topic', 'P-0001');
  await see(p, '#metrics', '2.10%');
  assert.equal(await p.locator('#ledger tbody tr').count(), 61);
  await p.locator('[data-input=weight]').fill('100');
  await p.locator('#apply').click();
  await see(p, '#comparison', '10 → 100');
  await see(p, '#paired', '2.10%');
  await p.locator('#reset').click();
  await see(p, '#badge', 'Reference');
  assert.ok(await p.locator('#comparison').isHidden());
  await p.locator('#next').click();
  await see(p, '#topic', 'P-0002');
  await p.goBack();
  await see(p, '#topic', 'P-0001');
  await p.locator('button[data-lab=payoff]').click();
  await see(p, '#topic', 'D-0001');
  assert.deepEqual(writes, ['/api/studies/D-0001/compare', '/api/studies/P-0001/compare']);
  assert.deepEqual(issues, []);
  console.log(
    'Scenario room passed: baseline, edited payoff, keyboard chart, actual CSV, reset, bounded navigation, portfolio peak/trough, reference-vs-edited ledger, history, lab switch and phone. No external requests or account access.',
  );
} catch (e) {
  console.error('Scenario journey: ' + stage);
  if (process.env.GITHUB_ACTIONS === 'true')
    console.error(
      '::error file=projects/trading-terminal/browser/trading_terminal_studies_journey.mjs::Scenario room failed during ' +
        stage,
    );
  throw e;
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
}
