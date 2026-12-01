import { spaces } from '../shared/between_us_spaces.mjs';
export async function run({ page, newContext, base, assert }) {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const path of ['/', ...spaces.map((s) => `/${s.slug}/`)]) {
    await page.goto(base + path);
    await page.getByRole('heading', { level: 1 }).waitFor();
    const width = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }));
    assert.ok(width.page <= width.viewport + 1, 'No horizontal overflow at ' + path);
  }
  await page.goto(base);
  await page.getByRole('link', { name: /Mixtape for Two/ }).waitFor();
  assert.equal(await page.locator('#space-list a').count(), spaces.length);
  const offline = await (
    await newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 680 } })
  ).newPage();
  await offline.goto(base);
  const fallback = offline.locator('noscript a');
  assert.equal(await fallback.count(), spaces.length);
  for (const slug of [
    'lantern-relay',
    'sidewalk-post',
    'counterpart-cafe',
    'common-hours',
  ]) {
    await offline.locator('nav.tonight a[href="' + slug + '/"]').click();
    await offline.getByRole('heading', { level: 1 }).waitFor();
    await offline.getByText(/Enable JavaScript/i).waitFor();
    await offline.goBack();
  }
}
