// Exercise the distributed product, not a mock renderer. The account store is deliberately absent.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { resolve, join } from 'node:path';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
if (!process.argv[2])
  throw Error('Pass an extracted Tapehouse kit (includes four offline books).');
const kit = resolve(process.argv[2]),
  { handler } = await import(
    pathToFileURL(join(kit, 'projects/trading-terminal/trading_terminal_server.mjs'))
  ),
  server = createServer(handler(null));
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port,
  dir = await mkdtemp(join(tmpdir(), 'th-fieldbooks-')),
  issues = [];
let browser,
  stage = 'launch';
const samples = [
  ['finance', 'finance_reserve', 'F-0504', 'cut-needed'],
  ['stock-market', 'stock_market_window', 'M-0001', 'reversed'],
  ['trading-terminal', 'trading_terminal_ladder', 'T-0005', 'Partial'],
  ['free-demo-account', 'demo_account_lots', 'A-0002', '-2.75'],
];
async function see(p, selector, txt) {
  await p.locator(selector).filter({ hasText: txt }).first().waitFor();
}
async function openID(p, id) {
  await p.locator('#code').fill(id);
  await p.locator('#code').press('Enter');
  await see(p, '#case-id', id);
  await p.locator('#sheet').waitFor();
}
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--disable-gpu', '--disable-dev-shm-usage'],
  });
  const ctx = await browser.newContext({
      viewport: { width: 1240, height: 840 },
      acceptDownloads: true,
    }),
    p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (
      u.origin !== base ||
      r.headers()['x-tapehouse-key'] ||
      (r.method() === 'POST' && !/^\/api\/fieldbook\/[FMTA]-\d{4}\/grade$/.test(u.pathname))
    )
      issues.push('Unexpected network or account mutation.');
  });
  p.on('response', (r) => {
    if (r.status() >= 400)
      issues.push('HTTP ' + r.status() + ' ' + new URL(r.url()).pathname);
  });
  for (const [slug, , id, answer] of samples) {
    stage = 'online ' + id;
    await p.goto(base + '/' + slug + '/');
    await p.locator('.practice-banner a').first().click();
    await see(p, '#case-id', id);
    await p.locator('#sheet').waitFor();
    if (slug === 'finance') {
      await p.locator('#keep-notes').check();
      await p.locator('#pin').click();
      await p.locator('[name=choice][value="no-cut"]').check();
      await p.locator('#check').click();
      await see(p, '#verdict', 'Review the evidence');
      await see(p, '#notebook', 'Try again · 1');
    }
    if (slug === 'free-demo-account') await p.locator('#amount').fill(answer);
    else await p.locator(`[name=choice][value="${answer}"]`).check();
    await p.locator('#check').click();
    await see(p, '#verdict', 'Correct decision');
    if (slug === 'finance') {
      await see(p, '#notebook', 'Try again · 0');
      await p.locator('#trace .plot').press('ArrowLeft');
      await p.locator('#handoff a').click();
      await p.locator('#apply-practice').waitFor();
      assert.equal(await p.locator('#opening').inputValue(), '240000.00');
      await p.locator('#apply-practice').click();
      assert.equal(await p.locator('#cut').inputValue(), '10075.00');
    }
    if (slug === 'trading-terminal') {
      await p.locator('#pin').click();
      const [d] = await Promise.all([
        p.waitForEvent('download'),
        p.locator('#download-evidence').click(),
      ]);
      assert.equal(d.suggestedFilename(), 'T-0005-evidence.csv');
      assert.match(await readFile(await d.path(), 'utf8'), /Executable level/);
    }
  }
  stage = 'notebook, offline printable packet and phone';
  await p.reload();
  await p.locator('#sheet').waitFor();
  await see(p, '#pin-count', '2 pinned');
  assert.ok(await p.locator('#keep-notes').isChecked());
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('#packet').click()]);
  assert.equal(d.suggestedFilename(), 'Tapehouse-worksheet.html');
  const dest = join(dir, 'packet.html');
  await d.saveAs(dest);
  const printCtx = await browser.newContext({ offline: true, javaScriptEnabled: false });
  const pp = await printCtx.newPage();
  await pp.goto(pathToFileURL(dest).href);
  assert.equal(await pp.locator('main>article').count(), 2);
  assert.equal(await pp.locator('#key article').count(), 2);
  assert.ok((await pp.locator('#key').textContent()).includes('₹2,671.40'));
  await printCtx.close();
  await p.setViewportSize({ width: 320, height: 760 });
  for (const id of ['F-6240', 'M-6240', 'T-6240', 'A-6240']) {
    await openID(p, id);
    assert.ok(await p.locator('#next').isDisabled());
    await p.locator('#reveal').click();
    await see(p, '#verdict', 'Worked example');
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
      '320px layout: ' + id,
    );
  }
  stage = 'standalone four-book reader';
  const off = await browser.newContext({ offline: true });
  const fp = await off.newPage();
  fp.setDefaultTimeout(8000);
  fp.on('request', (r) => {
    if (/^https?:/i.test(r.url())) issues.push('HTTP from offline edition');
  });
  fp.on('pageerror', (e) => issues.push(e.message));
  for (const [slug, stem, id, answer] of samples) {
    await fp.goto(pathToFileURL(join(kit, 'Open-Fieldbooks.html')).href);
    await fp.locator(`a[href="projects/${slug}/${stem}_fieldbook.html"]`).click();
    await fp.locator('#card').waitFor();
    await fp.locator('#number').fill(String(Number(id.slice(2))));
    await fp.locator('#number').press('Enter');
    await see(fp, '#code', id);
    if (slug === 'free-demo-account') await fp.locator('#amount').fill(answer);
    else await fp.locator(`input[name=choice][value="${answer}"]`).check();
    await fp.locator('#check').click();
    await see(fp, '#verdict', 'Correct decision');
    await fp.locator('#number').fill('6240');
    await fp.locator('#number').press('Enter');
    await see(fp, '#code', id[0] + '-6240');
    assert.ok(await fp.locator('#next').isDisabled());
  }
  assert.deepEqual(issues, []);
  console.log(
    'Fieldbooks passed: 4 desk-to-case handoffs, exact scoring and draft import, pinned/retry queues, real CSV and no-JS packet, 320px layouts, 4 zero-network standalone books through their last chapter.',
  );
} catch (e) {
  console.error('Fieldbook journey: ' + stage);
  if (process.env.GITHUB_ACTIONS === 'true')
    console.error(
      `::error file=projects/trading-terminal/browser/trading_terminal_fieldbook_journey.mjs::Fieldbook journey failed during ${stage}.`,
    );
  throw e;
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  await rm(dir, { recursive: true, force: true });
}
