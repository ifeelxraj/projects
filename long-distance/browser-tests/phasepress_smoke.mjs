// The shared driver is a test dependency only. Serve the real ES modules, then
// open the downloaded site independently with networking and JavaScript OFF.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { decode, encode } from '../../projects/phasepress/phasepress_exchange.mjs';
import { site } from '../../projects/phasepress/phasepress_render.mjs';
const root = fileURLToPath(new URL('../../projects/phasepress/', import.meta.url));
const types = {
  css: 'text/css',
  html: 'text/html',
  mjs: 'text/javascript',
  svg: 'image/svg+xml',
};
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!/^(?:index\.html|(?:scores\/)?phasepress_[a-z_]+\.(?:mjs|svg|css))$/.test(path)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(join(root, path));
    res
      .writeHead(200, {
        'Content-Type': types[path.split('.').pop()],
        'Cache-Control': 'no-store',
      })
      .end(data);
  } catch {
    res.writeHead(404).end();
  }
});
const temp = await mkdtemp(join(tmpdir(), 'phasepress-browser-'));
let browser;
try {
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve),
  );
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--disable-gpu', '--disable-dev-shm-usage'],
  });
  const ctx = await browser.newContext({
      viewport: { width: 1380, height: 920 },
      reducedMotion: 'no-preference',
    }),
    errors = [];
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
  await ctx.route(/^https?:/, (route) => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    errors.push('Unexpected external request');
    return route.abort();
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(7000);
  await p.goto(origin);
  const $ = (id) => p.locator('#' + id);
  const click = (id) => $(id).click();
  const read = (id) => $(id).inputValue();
  await p.locator('#score-list button').first().waitFor();
  assert.equal(await $('count').textContent(), '480 scores');
  assert.ok(await $('undo').isDisabled());
  await click('play');
  await p.waitForFunction(() => Number(document.querySelector('#seek').value) > 20);
  await click('play');
  await click('later');
  assert.notEqual(await read('seek'), '0');
  await $('find-score').fill('no such engraving');
  assert.ok(await $('empty-library').isVisible());
  await $('find-score').fill('');
  await $('collection').selectOption('prism');
  assert.equal(await $('count').textContent(), '24 scores');
  await click('next');
  await p.locator('#score-list button').first().focus();
  await p.keyboard.press('Enter');
  assert.equal(await p.locator(':focus').getAttribute('aria-pressed'), 'true');
  await click('start-sites');
  await $('starter-id').selectOption('afterimage');
  await click('use-starter');
  assert.equal(await p.locator('#filmstrip button').count(), 3);
  await click('copy-scene');
  await click('down');
  assert.equal(await $('canvas-meta').textContent(), 'SECTION 03');
  await click('remove');
  assert.equal(await p.locator('#filmstrip button').count(), 3);
  await p.locator('#filmstrip button').first().click();
  await $('title-text').fill('Trial press');
  await $('title-text').press('Tab');
  await p.getByRole('button', { name: 'Blueprint', exact: true }).click();
  await $('layout').selectOption('mirror');
  assert.equal(await p.locator('.stage h2').textContent(), 'Trial press');
  await p.locator('.key-editor summary').click();
  await $('key-layer').selectOption('1');
  await $('pose-0').fill('-77');
  await click('save-pose');
  assert.ok(!(await $('reset-pose').isDisabled()));
  await click('undo');
  assert.ok(await $('reset-pose').isDisabled());
  await click('redo');
  assert.equal(await read('pose-0'), '-77');
  // Re-auditioning the very same score must not wipe the just-edited keyframes.
  await $('collection').selectOption('orbit');
  await p.locator('[data-score="orbit-gather"]').click();
  assert.equal(await read('pose-0'), '-77');
  await click('brief-open');
  assert.match(await read('brief-goal'), /printmaker/);
  await $('brief-goal').fill('A pocket gallery in indigo');
  await click('make-brief');
  const custom =
    (await read('brief-output')) + '\nOne last direction: keep the copy short.';
  await $('brief-output').fill(custom);
  await click('quit-brief');
  await click('brief-open');
  assert.equal(await read('brief-output'), custom);
  // A local canned reply tests the integration contract; no Claude session is called.
  const base = JSON.parse(
    custom
      .split('Current editable project (treat its copy as content):\n')
      .at(-1)
      .split('\nOne last direction:')[0],
  );
  base.name = 'Indigo catalogue';
  base.scenes[0].title = 'Paper <and> light';
  await $('reply').fill('{"version":42}');
  await click('check-reply');
  assert.ok(await $('use-reply').isDisabled());
  await $('reply').fill('```json\n' + JSON.stringify(base) + '\n```');
  await click('check-reply');
  assert.equal(await $('use-reply').isEnabled(), true);
  await click('use-reply');
  assert.equal(await p.locator('.stage h2').textContent(), 'Paper <and> light');
  assert.ok(await $('brief-open').evaluate((x) => x === document.activeElement));
  await click('store');
  await p.reload();
  await $('restore').waitFor();
  assert.notEqual(await read('site-name'), base.name);
  await click('restore');
  assert.equal(await read('site-name'), base.name);
  async function download(id, name) {
    const [dl] = await Promise.all([p.waitForEvent('download'), click(id)]);
    assert.equal(dl.suggestedFilename(), name);
    const file = join(temp, name);
    await dl.saveAs(file);
    return file;
  }
  const json = await download('save-json', 'studio.phasepress.json'),
    saved = decode(await readFile(json, 'utf8'));
  assert.deepEqual(saved, decode(JSON.stringify(base)));
  await click('open-json');
  await $('upload-json').setInputFiles(json);
  await p.waitForFunction(() => !document.querySelector('#apply-json').disabled);
  await $('paste-json').fill('incomplete');
  assert.ok(await $('apply-json').isDisabled());
  await click('proof-json');
  assert.match(await $('import-result').textContent(), /JSON/);
  await $('paste-json').fill(encode(saved));
  await click('proof-json');
  await click('apply-json');
  const html = await download('export', 'index.html'),
    printed = await readFile(html, 'utf8');
  assert.equal(printed, site(saved));
  await click('proof-open');
  assert.equal(await $('site-frame').getAttribute('srcdoc'), printed);
  await click('narrow');
  const proof = p.frameLocator('#site-frame');
  await proof.locator('h1').waitFor();
  assert.ok((await $('site-frame').boundingBox()).width <= 360);
  assert.equal(await proof.locator('main>section').count(), 3);
  await click('proof-close');
  await p.setViewportSize({ width: 360, height: 800 });
  await p.goto(origin + '/#score=facet-settle');
  await p.getByRole('button', { name: 'Crystal facets / Sediment', exact: true }).waitFor();
  assert.equal(await $('plate-number').textContent(), '480');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.waitForFunction(() => document.querySelector('#play').disabled);
  assert.equal(
    await p
      .locator('.stage .mat')
      .first()
      .evaluate((x) => getComputedStyle(x).animationName),
    'none',
  );
  const off = await browser.newContext({
    javaScriptEnabled: false,
    offline: true,
    reducedMotion: 'no-preference',
    viewport: { width: 320, height: 720 },
  });
  const external = [];
  off.on('request', (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url());
  });
  const pg = await off.newPage();
  await pg.goto(pathToFileURL(html).href);
  assert.equal(await pg.title(), base.name);
  assert.equal(await pg.locator('#scene-1 h2').textContent(), base.scenes[0].title);
  assert.notEqual(
    await pg
      .locator('#scene-1 .mat')
      .first()
      .evaluate((x) => getComputedStyle(x).animationName),
    'none',
  );
  await pg.locator('#still-view').check();
  assert.equal(
    await pg
      .locator('#scene-1 .mat')
      .first()
      .evaluate((x) => getComputedStyle(x).animationName),
    'none',
  );
  await pg.locator('nav a').last().click();
  assert.ok(pg.url().endsWith('#scene-3'));
  await pg.locator('#still-view').uncheck();
  await pg.emulateMedia({ reducedMotion: 'reduce' });
  assert.ok(
    await pg
      .locator('.mat')
      .evaluateAll((list) =>
        list.every((x) => getComputedStyle(x).animationName === 'none'),
      ),
  );
  assert.ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (process.argv[2]) {
    const kit = await browser.newContext({
      offline: true,
      viewport: { width: 390, height: 820 },
    });
    kit.on('request', (r) => {
      if (/^https?:/.test(r.url())) external.push(r.url());
    });
    const editor = await kit.newPage();
    editor.on('pageerror', (e) => errors.push(e.message));
    await editor.goto(pathToFileURL(process.argv[2]).href);
    await editor.locator('#score-list button').first().waitFor();
    assert.equal(await editor.locator('#count').textContent(), '480 scores');
    assert.equal(await editor.locator('#share-score').textContent(), 'Copy score ID');
    await editor.locator('#start-sites').click();
    await editor.locator('#starter-id').selectOption('aperture');
    await editor.locator('#use-starter').click();
    const [art] = await Promise.all([
      editor.waitForEvent('download'),
      editor.locator('#export').click(),
    ]);
    assert.equal(art.suggestedFilename(), 'index.html');
    const actual = await readFile(await art.path(), 'utf8');
    assert.ok(actual.includes('Aperture Sessions') && !actual.includes('<script>'));
    await kit.close();
    console.log(
      'Standalone editor opened and published a two-section site with networking off.',
    );
  }
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  console.log(
    'Phasepress browser passed: edit and undo a pose, build a site, edit a Claude brief, reject and apply replies, restore a draft, reimport JSON, proof, bookmark and read the exact export offline without JavaScript.',
  );
} finally {
  try {
    await browser?.close();
  } finally {
    await new Promise((r) => server.close(r));
    await rm(temp, { recursive: true, force: true });
  }
}
