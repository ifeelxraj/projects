import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { resolve, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { manualClipboard } from './between_us_postcards.fixture.mjs';
import { practiceFlow } from './second_line_practice.scenario.mjs';
if (process.argv.length !== 3)
  throw Error('Pass the path to the packaged Second-Line.html.');
const file = resolve(process.argv[2]);
assert.equal(basename(file), 'Second-Line.html');
const url = pathToFileURL(file).href,
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--disable-gpu', '--disable-dev-shm-usage'],
  });
try {
  const ctx = await browser.newContext({
      offline: true,
      viewport: { width: 320, height: 720 },
    }),
    p = await ctx.newPage(),
    errors = [],
    requests = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.on('request', (r) => {
    if (r.url() !== url && !/^(data|blob):/.test(r.url())) requests.push(r.url());
  });
  await ctx.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (e) =>
      console.error('Content policy violation: ' + e.violatedDirective),
    ),
  );
  await p.clock.setFixedTime(new Date('2030-01-02T12:00:00Z'));
  await manualClipboard(p);
  await p.goto(url);
  await practiceFlow(p, assert);
  const download = p.waitForEvent('download');
  await p.getByRole('button', { name: 'Calendar .ics' }).click();
  const ics = await readFile(await (await download).path(), 'utf8');
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 2);
  await p
    .getByLabel('Recommendation JSON')
    .fill(await readFile(resolve(dirname(file), 'sample-recommendation.json'), 'utf8'));
  await p.getByRole('button', { name: 'Check recommendation' }).click();
  assert.equal(await p.locator('#coach-apply').isDisabled(), false);
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
  console.log(
    'PASS Second-Line.html offline: DST, calendar download, keyboard rehearsal, fictional brief and reviewed return; zero extra file or network requests.',
  );
} finally {
  await browser.close();
}
