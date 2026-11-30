// Exercise the published UI, including actual downloadable media, with all network traffic blocked.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

async function downloaded(page, action) {
  const [file] = await Promise.all([page.waitForEvent('download'), action()]);
  assert.equal(await file.failure(), null);
  return readFile(await file.path());
}
export async function fieldwork(page, meta, card) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const wrong = (card.answer + 1) % 3;
  await page.getByRole('radio').nth(wrong).check();
  await button('Check decision').click();
  assert.match(await page.locator('#status').innerText(), /Needs review/);
  await page.getByRole('radio').nth(card.answer).check();
  await button('Check decision').click();
  assert.match(await page.locator('#status').innerText(), /Case solved/);
  await button(`Load ${String.fromCharCode(65 + wrong)} in workbench`).click();
  assert.ok(await page.locator('#findings [data-pass=false]').count());
  await page.locator('#editor').fill('{');
  await button('Evaluate record').click();
  assert.match(await page.locator('#verdict').innerText(), /Cannot read record/);
  await button('Restore starter').click();
  assert.match(await page.locator('#verdict').innerText(), /Meets this edition/);
  const note = await downloaded(page, () => button('Download review note').click());
  assert.match(note.toString(), /Meets this profile/);
  if (meta.kind === 'claude-tools') {
    await page.locator('#source-note').fill('Fictional exhibit label from the local test.');
    await button('Build tool pack').click();
    const pack = JSON.parse(await page.locator('#tool-pack').innerText());
    assert.equal(pack.tools[0].name, meta.rules.tool);
    assert.equal(pack.tools[0].input_schema.additionalProperties, false);
    assert.match(pack.messages[0].content, /Fictional exhibit/);
    assert.deepEqual(
      JSON.parse(await downloaded(page, () => button('Download tool pack').click())),
      pack,
    );
  }
  if (meta.kind === 'claude-video') {
    await page.locator('#film-subject').fill('An accessible museum label');
    await button('Build Claude brief').click();
    assert.match(await page.locator('#story-brief').innerText(), /accessible museum/);
    // Import a changed storyboard, scrub the actual canvas, then restore the edition example for export.
    const draft = { ...card.records[card.answer], title: 'Caption proof' };
    await page.locator('#editor').fill(JSON.stringify(draft));
    await button('Refresh preview').click();
    await page.locator('#frame').focus();
    await page.keyboard.press('End');
    assert.ok(Number(await page.locator('#frame').inputValue()) > 0);
    const edited = await downloaded(page, () => button('Save storyboard JSON').click());
    assert.deepEqual(JSON.parse(edited), draft);
    await button('Restore starter').click();
    const storyboard = await downloaded(page, () => button('Save storyboard JSON').click());
    const vtt = await downloaded(page, () => button('Save captions').click());
    assert.deepEqual(JSON.parse(storyboard), card.records[card.answer]);
    assert.match(vtt.toString(), /^WEBVTT\n/);
    await button('Render video').click();
    await button('Cancel render').click();
    await page.getByText('Render canceled. No clip saved.', { exact: true }).waitFor();
    assert.ok(await page.getByText('Download video', { exact: true }).isHidden());
    await button('Render video').click();
    const link = page.getByRole('link', { name: 'Download video' });
    await link.waitFor({ timeout: 30000 });
    const movie = await downloaded(page, () => link.click());
    assert.equal(movie.subarray(0, 4).toString('hex'), '1a45dfa3');
    assert.ok(movie.length > 1000);
    // A nonempty container is not enough: decode a frame in the browser's own player.
    await page.locator('video').evaluate(async (v) => {
      v.muted = true;
      await v.play();
    });
    await page.waitForFunction(() => {
      const v = document.querySelector('video');
      return v.readyState >= 2 && v.currentTime > 0;
    });
    assert.deepEqual(
      await page.locator('video').evaluate((v) => [v.videoWidth, v.videoHeight]),
      [meta.rules.width, meta.rules.height],
    );
    if (process.env.STUDIO_MEDIA_DIR) {
      const dest = process.env.STUDIO_MEDIA_DIR;
      await mkdir(dest, { recursive: true });
      await Promise.all(
        [
          ['sample.webm', movie],
          ['sample.vtt', vtt],
          ['storyboard.json', storyboard],
        ].map(([n, b]) => writeFile(join(dest, n), b)),
      );
    }
    await page.locator('#editor').fill('{}');
    assert.ok(await link.isHidden(), 'editing must invalidate the prior download');
  }
}
