import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
if (!process.argv[2]) throw Error('Pass the extracted Tapehouse kit.');
const kit = resolve(process.argv[2]),
  mod = (n) => import(pathToFileURL(join(kit, 'projects/trading-terminal', n + '.mjs'))),
  { handler } = await mod('trading_terminal_server'),
  { studyCommand } = await mod('trading_terminal_study_cli');
const server = createServer(handler(null));
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port,
  issues = [],
  posts = [];
let b,
  stage = 'launch';
const labs = [
  {
    slug: 'finance',
    id: 'C-0182',
    expect: '₹9,740.00',
    witness: 'Lowest balance',
    row: '2 Sun',
    key: 'weekday',
    value: '0',
    select: true,
  },
  {
    slug: 'stock-market',
    id: 'V-0025',
    expect: '₹1,332.29',
    witness: 'Half of volume',
    row: '11:37',
    key: 'length',
    value: '35',
  },
  {
    slug: 'trading-terminal',
    id: 'B-0001',
    expect: 'Both touched',
    witness: 'First exit',
    row: '09:17',
    key: 'take',
    value: '24',
  },
  {
    slug: 'free-demo-account',
    id: 'U-0113',
    expect: '-1.02%',
    witness: 'External cash flow',
    row: '10:54',
    key: 'flow',
    value: '-12500',
  },
];
try {
  b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--disable-gpu', '--disable-dev-shm-usage'],
  });
  const ctx = await b.newContext({
      viewport: { width: 320, height: 800 },
      acceptDownloads: true,
    }),
    p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('request', (r) => {
    if (r.url().startsWith('blob:')) return;
    const u = new URL(r.url());
    if (u.origin !== base || r.headers()['x-tapehouse-key'])
      issues.push('Unexpected origin or account access');
    if (r.method() === 'POST') posts.push(u.pathname);
  });
  const catalog = await (await ctx.request.get(base + '/api/studies')).json();
  const shelfLabel = catalog.total.toLocaleString('en-IN') + ' reference experiments';
  for (const l of labs) {
    stage = l.id + ' reference';
    await p.goto(base + '/' + l.slug + '/');
    await p.locator(`a[href="/labs/?case=${l.id}"]`).click();
    await p.locator('#metrics').filter({ hasText: l.expect }).waitFor();
    // The chip visually uppercases its label. Check the visible count and words independently of that CSS casing.
    assert.equal(
      (await p.locator('#shelf-size').innerText()).trim().toLowerCase(),
      shelfLabel,
    );
    const before = await p.locator('#metrics').innerText();
    await p.getByRole('button', { name: l.witness, exact: false }).click();
    const focused = p.locator('#ledger tbody tr:focus');
    await focused.waitFor();
    assert.ok((await focused.locator('td').first().innerText()).includes(l.row));
    if (l.id === 'V-0025') {
      await p.locator('#curve').press('Home');
      assert.match(await p.locator('#reading').innerText(), /^10:49/);
      await p.locator('#curve').press('End');
      assert.match(await p.locator('#reading').innerText(), /^12:18/);
    }
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
      '320px ' + l.id,
    );
    stage = l.id + ' edited receipt';
    const input = p.locator(`[data-input="${l.key}"]`);
    if (l.select) await input.selectOption(l.value);
    else await input.fill(l.value);
    await p.locator('#apply').click();
    await p.locator('#badge').filter({ hasText: 'What if' }).waitFor();
    await p.locator('#paired').filter({ hasText: l.expect }).waitFor();
    const [d] = await Promise.all([
      p.waitForEvent('download'),
      p.locator('#receipt').click(),
    ]);
    assert.equal(d.suggestedFilename(), l.id + '-what-if-receipt.json');
    const check = JSON.parse(await studyCommand(['verify', await d.path()]));
    assert.equal(check.id, l.id);
    assert.equal(check.mode, 'what-if');
    assert.equal(check.reproduced, true);
    await p.locator('#reset').click();
    await p.locator('#badge').filter({ hasText: 'Reference' }).waitFor();
    assert.equal(await p.locator('#metrics').innerText(), before);
  }
  assert.deepEqual(
    posts,
    labs.map((l) => '/api/studies/' + l.id + '/compare'),
  );
  assert.deepEqual(issues, []);
  console.log(
    'Liquidity release passed: four desk links at 320px, marked ledger witnesses, keyboard bounds, comparisons, actual downloaded receipts independently replayed in the packaged CLI, reset, no account access or external requests.',
  );
} catch (e) {
  console.error('Liquidity journey failed at ' + stage);
  if (process.env.GITHUB_ACTIONS === 'true')
    console.error(
      '::error file=projects/trading-terminal/browser/trading_terminal_liquidity_journey.mjs::Failure at ' +
        stage,
    );
  throw e;
} finally {
  await b?.close();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
}
