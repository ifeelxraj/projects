/** Optional real-browser test. Fresh browser storage, no microphone or language-model calls. */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { makeServer } from '../jarvis-server.mjs';
import { checkRestore } from './jarvis-restore-journey.mjs';

const server = makeServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--disable-dev-shm-usage', '--disable-gpu'],
  });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const page = await ctx.newPage(),
    issues = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('request', (r) => {
    if (!r.url().startsWith('blob:') && new URL(r.url()).origin !== origin)
      issues.push('Unexpected external request.');
  });
  const see = (s, txt) => page.locator(s).filter({ hasText: txt }).first().waitFor();
  async function submit(command) {
    await page.locator('#prompt').fill(command);
    await page.locator('#prompt').press('Enter');
  }
  await page.goto(origin);
  await see('#chat-log', 'Standing by');
  if (process.env.JARVIS_SCREEN_DIR)
    await page.screenshot({
      path: join(process.env.JARVIS_SCREEN_DIR, 'jarvis-desktop.png'),
      fullPage: true,
    });
  await page.getByRole('button', { name: 'Add a task Put work in your queue' }).click();
  await page.locator('#task-name').fill('Review launch');
  await page.locator('#task-minutes').fill('20');
  await page.locator('#task-priority').selectOption('high');
  await page.getByRole('button', { name: 'Add to queue' }).click();
  await see('#task-list', 'Review launch');
  await page.getByRole('button', { name: 'Build plan' }).click();
  await see('#chat-log', '20 of 30 minutes planned');
  await submit('note: Keep <draft> & checklist');
  await see('#chat-log', 'Filed N02 in memory: Keep <draft> & checklist');
  await submit('timer 1s for Stand up');
  await see('#chat-log', 'Timer finished: Stand up');
  await submit('calculate 12 * (8 - 3)');
  await see('#chat-log', '= 60');
  await page.reload();
  await see('#chat-log', 'Standing by');
  assert.equal(await page.locator('.message.user').count(), 0);
  await page.locator('[data-page=memory]').click();
  await see('#note-list', 'Keep <draft> & checklist');
  await page.locator('#note-search').fill('missing');
  await see('#note-list', 'No notes match');
  await page.locator('[data-page=tasks]').click();
  await page.getByRole('button', { name: 'Complete T01: Review launch' }).click();
  await page.locator('#task-filter').selectOption('done');
  await see('#task-list', 'Review launch');
  await page.locator('[data-page=settings]').click();
  await see('#model-state', 'Off.');
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#download-data').click(),
  ]);
  assert.equal(file.suggestedFilename(), 'jarvis-workspace.json');
  const saved = JSON.parse(await readFile(await file.path(), 'utf8'));
  assert.equal(saved.tasks[0].done, true);
  assert.equal(saved.notes[0].text, 'Keep <draft> & checklist');
  assert.equal(saved.timer, null);
  await page.locator('[data-page=library]').click();
  await page.locator('.cmd-card').filter({ hasText: 'Do the math' }).click();
  assert.match(await page.locator('#prompt').inputValue(), /^calculate/);
  await submit('/ask Something general');
  await see('#chat-log', 'Open-ended chat is off');
  await page.setViewportSize({ width: 320, height: 780 });
  await page.reload();
  await see('#chat-log', 'Standing by');
  for (const key of ['memory', 'tasks', 'focus', 'library', 'settings', 'console']) {
    await page.locator('#open-nav').click();
    await page.locator(`[data-page=${key}]`).click();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
      key + ' overflows at 320px',
    );
  }
  if (process.env.JARVIS_SCREEN_DIR)
    await page.screenshot({
      path: join(process.env.JARVIS_SCREEN_DIR, 'jarvis-mobile.png'),
      fullPage: true,
    });
  await checkRestore(browser, origin, await readFile(await file.path()), saved);
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('jarvis:desk:v1'))), saved);
  assert.deepEqual(issues, []);
  console.log(
    'Desktop and 320px phone passed: task, real plan, timer expiry, note search, calculation, reload, export, unsupported model, and separate device storage. No external request.',
  );
} finally {
  if (browser) await browser.close();
  await new Promise((r) => server.close(r));
}
