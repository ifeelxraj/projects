// Exercise the actual curriculum, not generated DOM fixtures. Only publishable
// assets are served. The optional portable build is tested with networking off.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { lookup, command } from '../../projects/signal-school/signal_school_cli.mjs';
import { contrastCase } from '../../projects/signal-school/signal_school_counter.mjs';
import { decode } from '../../projects/phasepress/phasepress_exchange.mjs';
import { site } from '../../projects/phasepress/phasepress_render.mjs';
const root = fileURLToPath(new URL('../../projects/signal-school/', import.meta.url)),
  types = {
    html: 'text/html',
    css: 'text/css',
    mjs: 'text/javascript',
    json: 'application/json',
    jsonl: 'application/x-ndjson',
    svg: 'image/svg+xml',
  };
const srv = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (
    !/^(?:index\.html|signal_school_[a-z_]+\.(?:mjs|css|json|svg)|courses\/signal_school_[a-z-]+\.json|cases\/[a-z-]+\/signal_school_[a-z-]+\.jsonl)$/.test(
      path,
    )
  ) {
    res.writeHead(404).end();
    return;
  }
  try {
    const bytes = await readFile(join(root, path));
    res.writeHead(200, { 'Content-Type': types[path.split('.').pop()] }).end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
const temp = await mkdtemp(join(tmpdir(), 'signal-school-'));
let browser;
try {
  await new Promise((resolve, reject) =>
    srv.once('error', reject).listen(0, '127.0.0.1', resolve),
  );
  const origin = `http://127.0.0.1:${srv.address().port}`;
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--disable-gpu', '--disable-dev-shm-usage'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1320, height: 880 } }),
    errors = [];
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
  await ctx.route(/^https?:/, (r) => {
    if (new URL(r.request().url()).origin === origin) return r.continue();
    errors.push('Unexpected external request');
    return r.abort();
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  const $ = (id) => p.locator('#' + id),
    click = (id) => $(id).click(),
    text = (id) => $(id).textContent();
  async function at(id) {
    await p.waitForFunction(
      (id) =>
        location.hash === '#case=' + id &&
        document.getElementById('case').value === String(+id.split('.')[2]),
      id,
    );
  }
  async function judge(st) {
    for (const r of st.c.rules)
      await $('flag-' + r.id).setChecked(st.row.expect.includes(r.id));
    await click('grade');
    assert.match(await text('result'), /Exact review/);
  }
  async function download(id) {
    const [dl] = await Promise.all([p.waitForEvent('download'), click(id)]);
    const path = join(temp, dl.suggestedFilename());
    await dl.saveAs(path);
    return await readFile(path, 'utf8');
  }
  await p.goto(origin + '/#case=sources.park.074');
  await at('sources.park.074');
  assert.match(await text('course-count'), /12 courses · 72 briefs/);
  await $('tab-review').focus();
  await p.keyboard.press('End');
  assert.equal(await $('tab-atlas').getAttribute('aria-selected'), 'true');
  await p.keyboard.press('Home');
  assert.ok(await $('view-review').isVisible());
  const all = await command(['courses']);
  for (const c of all) {
    const first = c.briefs[0];
    await p.locator(`[data-course="${c.id}"]`).click();
    await at(`${c.id}.${first}.001`);
    await $('case').selectOption('128');
    await at(`${c.id}.${first}.128`);
    await judge(await lookup(`${c.id}.${first}.128`));
  }
  await click('find-open');
  await $('find-words').fill('not-a-brief');
  assert.match(await text('find-count'), /^0 /);
  await $('find-words').fill('caption kiosk');
  await p.locator('#find-results button').first().click();
  await at('storyboard.kiosk.001');
  await $('case').selectOption('84');
  await at('storyboard.kiosk.084');
  let st = await lookup('storyboard.kiosk.084');
  await judge(st);
  await click('tab-lab');
  if (st.row.repairs.length) {
    for (const input of await p.locator('#repair-list input').all()) await input.check();
    await click('repair-apply');
    assert.match(await text('repair-answer'), /All seven/);
  }
  await p.locator('#bench-values input').first().fill('-2');
  await click('bench-run');
  assert.match(await text('bench-answer'), /nonnegative/);
  await click('bench-reset');
  await click('bench-run');
  assert.match(await text('bench-answer'), /Clear|Hold/);
  await click('predict-' + contrastCase(st).direction);
  assert.match(await text('counter-answer'), /^Correct/);
  await click('transfer-run');
  assert.match(await text('transfer-out'), /of seven/);
  await click('claude-open');
  await $('claude-goal').fill('Read this synthetic kiosk proof');
  await click('claude-build');
  assert.ok((await $('claude-text').inputValue()).includes(st.row.id));
  await $('claude-text').fill(
    (await $('claude-text').inputValue()) + '\nUse a concise tone.',
  );
  await $('claude-reply').fill('{"holds":[]}');
  await click('claude-check');
  assert.ok(await $('claude-use').isDisabled());
  await $('claude-reply').fill(
    '```json\n' + JSON.stringify({ id: st.row.id, holds: st.row.expect }) + '\n```',
  );
  await click('claude-check');
  await click('claude-use');
  await click('tab-review');
  await click('grade');
  assert.match(await text('result'), /Exact review/);
  await click('tab-record');
  await $('receipt-note').fill('Keep the scope <local>.');
  const raw = await download('receipt-out'),
    receipt = JSON.parse(raw);
  assert.equal(receipt.id, st.row.id);
  assert.deepEqual(receipt.evidence, st.row.x);
  await click('journal-save');
  assert.match(await text('journal-status'), /1 saved/);
  assert.equal((await download('report-csv')).trim().split('\r\n').length, 8);
  const folio = decode(await download('folio-export'));
  assert.equal(folio.scenes.length, 8);
  const printed = join(temp, 'lesson.html');
  await writeFile(printed, site(folio));
  await click('receipt-in');
  await $('receipt-raw').fill(JSON.stringify({ ...receipt, evidence: [] }));
  await click('receipt-check');
  await p.waitForFunction(() =>
    document.getElementById('receipt-status').textContent.includes('differs'),
  );
  assert.ok(await $('receipt-use').isDisabled());
  await $('receipt-raw').fill(raw);
  await click('receipt-check');
  await click('receipt-use');
  assert.match(await text('result'), /Exact review/);
  await click('tab-record');
  assert.equal(await $('receipt-note').inputValue(), receipt.note);
  await click('tab-atlas');
  await $('cover-held').selectOption('1');
  await $('cover-clear').selectOption('1');
  assert.ok(await $('cover-open').isDisabled());
  await $('cover-clear').selectOption('2');
  assert.equal(await p.locator('#cover-cases option').count(), 32);
  const match = await $('cover-cases').inputValue();
  await click('cover-open');
  await at(match);
  await click('tab-atlas');
  await $('tour-id').selectOption('service');
  await click('tour-start');
  await at('contracts.index.066');
  await judge(await lookup('contracts.index.066'));
  await click('tab-atlas');
  await click('tour-next');
  await at('release.reader.033');
  await click('practice-start');
  await judge(await lookup('release.reader.033'));
  await click('practice-next');
  await at('release.reader.062');
  assert.match(await text('practice-status'), /1\/5 reviewed/);
  await p.setViewportSize({ width: 360, height: 780 });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  for (const tab of ['review', 'lab', 'record', 'atlas']) {
    await click('tab-' + tab);
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      tab + ' page overflows',
    );
  }
  assert.ok(await $('alert').isHidden());
  const paper = await browser.newContext({
      javaScriptEnabled: false,
      offline: true,
      reducedMotion: 'reduce',
      viewport: { width: 360, height: 780 },
    }),
    reader = await paper.newPage();
  await reader.goto(pathToFileURL(printed).href);
  assert.equal(await reader.locator('main>section').count(), 8);
  assert.equal(
    await reader
      .locator('.mat')
      .first()
      .evaluate((e) => getComputedStyle(e).animationName),
    'none',
  );
  if (process.argv[2]) {
    const off = await browser.newContext({
      offline: true,
      viewport: { width: 390, height: 830 },
    });
    const external = [];
    off.on('request', (r) => {
      if (/^https?:/.test(r.url())) external.push(r.url());
    });
    const local = await off.newPage();
    local.on('pageerror', (e) => errors.push(e.message));
    await local.goto(pathToFileURL(process.argv[2]).href);
    await local.locator('#tab-review').waitFor();
    for (const c of all) {
      await local.locator(`[data-course="${c.id}"]`).click();
      await local.waitForFunction(
        (t) => document.getElementById('course-tag').textContent.endsWith(t),
        c.course,
      );
      assert.equal(await local.locator('.gate').count(), 7);
    }
    await local.locator('#grade').click();
    await local.locator('#tab-record').click();
    const [artifact] = await Promise.all([
      local.waitForEvent('download'),
      local.locator('#receipt-out').click(),
    ]);
    assert.equal(
      JSON.parse(await readFile(await artifact.path(), 'utf8')).id,
      'motion.press.001',
    );
    assert.deepEqual(external, []);
    console.log(
      'Portable HTML: all twelve local courses opened and exported with networking disabled.',
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    'Signal School Chrome: all twelve courses graded; bookmark, search, rational edits, repairs, Claude reply, receipts, journal, CSV, Phasepress, field assignment, practice session, keyboard and mobile passed.',
  );
} finally {
  try {
    await browser?.close();
  } finally {
    await new Promise((done) => srv.close(done));
    await rm(temp, { recursive: true, force: true });
  }
}
