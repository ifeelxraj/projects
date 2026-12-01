import { spaces } from '../shared/between_us_spaces.mjs';
export async function run({ page, base, assert }) {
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
}
