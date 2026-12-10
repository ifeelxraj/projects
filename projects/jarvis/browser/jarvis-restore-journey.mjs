/** Restore a real download into a second, populated browser profile. Nothing leaves the browser. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { STORAGE_KEY } from '../public/jarvis-state.mjs';

export async function checkRestore(browser, origin, bytes, exported) {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 780 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const raw = () => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  const see = (selector, hasText) => page.locator(selector).filter({ hasText }).waitFor();
  const dialog = page.getByRole('dialog', { name: 'Review workspace backup' });
  const replace = dialog.getByRole('button', { name: 'Replace workspace' });
  const cancel = dialog.getByRole('button', { name: 'Cancel' });
  const undo = page.getByRole('button', { name: 'Undo last restore' });
  const report = (text) => see('#backup-report', text);
  const choose = page.getByRole('button', { name: 'Preview backup…' });
  const payload = { name: 'jarvis-workspace.json', mimeType: 'application/json', buffer: bytes };
  async function select(file = payload) {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), choose.click()]);
    await picker.setFiles(file);
  }
  async function review(file) {
    await select(file);
    await dialog.waitFor();
  }
  async function navigate(key) {
    await page.locator('#open-nav').click();
    await page.locator(`[data-page=${key}]`).click();
  }
  async function addNote(p, text) {
    await p.locator('#note-text').fill(text);
    await p.getByRole('button', { name: 'Save note' }).click();
    await p.locator('#note-list').filter({ hasText: text }).waitFor();
  }
  try {
    await page.goto(origin + '/#memory');
    await see('#note-list', 'No saved notes');
    await addNote(page, 'Keep the destination desk');
    await navigate('settings');
    await see('#model-state', 'Off.');
    const original = await raw();
    await review();
    await see('#backup-current', '0 tasks · 0 completed');
    await see('#backup-incoming', '1 task · 1 completed');
    assert.match(await dialog.innerText(), /Nothing has changed yet/);
    assert.equal(await cancel.evaluate((e) => e === document.activeElement), true);
    await dialog.locator('summary').click();
    await see('#backup-items', 'Keep <draft> & checklist');
    assert.equal(await dialog.locator('draft').count(), 0);
    assert.ok(
      await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth),
      'backup preview overflows at 320px',
    );
    if (process.env.JARVIS_SCREEN_DIR)
      await page.screenshot({
        path: join(process.env.JARVIS_SCREEN_DIR, 'jarvis-backup-review.png'),
      });
    assert.equal(await raw(), original, 'selection was not read-only');
    await page.keyboard.press('Escape');
    await report('Restore canceled');
    assert.equal(await choose.evaluate((e) => e === document.activeElement), true);
    assert.equal(await raw(), original);
    await select({ ...payload, buffer: Buffer.from('{broken') });
    await report('not valid JSON');
    assert.equal(await dialog.count(), 0);
    assert.equal(await raw(), original);

    // A real peer editing the destination after preview must invalidate the earlier confirmation.
    await review();
    const peer = await ctx.newPage();
    await peer.goto(origin + '/#memory');
    await addNote(peer, 'Added from another tab');
    await see('#backup-problem', 'current desk changed');
    assert.equal(await replace.isDisabled(), true);
    await cancel.click();
    await peer.close();
    const before = await raw();
    assert.deepEqual(
      JSON.parse(before).notes.map((n) => n.text),
      ['Keep the destination desk', 'Added from another tab'],
    );

    await ctx.setOffline(true);
    const requests = [],
      track = (r) => requests.push(r.method() + ' ' + r.url());
    page.on('request', track);
    await review();
    await see('#backup-current', '2 notes');
    // Mimic a browser that can read its saved desk, but refuses the next write (quota/private mode).
    await page.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function () {
        Storage.prototype.setItem = set;
        throw new DOMException('Full', 'QuotaExceededError');
      };
    });
    await replace.click();
    await see('#backup-problem', 'current workspace was kept');
    assert.equal(await raw(), before);
    await cancel.click();

    await review();
    await replace.click();
    await report('Workspace restored');
    assert.deepEqual(JSON.parse(await raw()), exported);
    await undo.click();
    await report('Undo complete');
    assert.equal(await raw(), before);
    assert.equal(await undo.count(), 0);
    await review();
    await replace.click();
    await report('Workspace restored');
    assert.deepEqual(requests, [], 'preview, replace and undo must not send any requests');
    page.off('request', track);
    await ctx.setOffline(false);
    await page.reload();
    assert.equal(await undo.count(), 0, 'do not persist a second copy of private notes for undo');
    assert.deepEqual(JSON.parse(await raw()), exported);
    await navigate('memory');
    await see('#note-list', 'Keep <draft> & checklist');
    assert.doesNotMatch(
      await page.locator('#note-list').innerText(),
      /destination desk|another tab/,
    );
    await addNote(page, 'After restore');
    assert.equal(JSON.parse(await raw()).notes.at(-1).id, exported.seq + 1);
    await navigate('tasks');
    await page.locator('#task-filter').selectOption('done');
    await see('#task-list', 'Review launch');

    // Unreadable storage is inspect-only, even if the selected file is good.
    const damaged = '{unreadable';
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [STORAGE_KEY, damaged]);
    await page.reload();
    await see('#storage-alert', 'Session-only');
    await navigate('settings');
    await review();
    await see('#backup-problem', 'cannot replace this desk');
    assert.equal(await replace.isDisabled(), true);
    await cancel.click();
    assert.equal(await raw(), damaged);
    assert.deepEqual(errors, []);
    console.log(
      'Real workspace download: read-only phone preview, cancel, invalid JSON, stale peer, quota refusal, offline replace/undo, persistence, ID continuity and unreadable-storage protection passed.',
    );
  } finally {
    await ctx.close();
  }
}
