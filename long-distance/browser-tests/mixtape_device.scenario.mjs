import { fakeYouTube } from './mixtape_providers.fixture.mjs';
export async function run({ page, base, assert }) {
  // Offline provider contract test, not a claim that third-party audio streams are reachable.
  let sdkLoads = 0;
  await fakeYouTube(page, () => sdkLoads++);
  await page.goto(base + '/mixtape/');
  await page.locator('#create').click();
  await page.locator('#song-url').fill('https://youtu.be/abcdefghijk');
  await page.getByRole('button', { name: 'Add to our mixtape' }).click();
  await page.locator('#current-title').filter({ hasText: 'June, Side A' }).waitFor();
  assert.equal(sdkLoads, 0);
  await page.locator('#enable-player').click();
  const media = page.frameLocator('#embed iframe').locator('[data-media="abcdefghijk"]');
  await media.waitFor({ state: 'attached' });
  await page.locator('#play').click();
  await page
    .frameLocator('#embed iframe')
    .locator('[data-play="yes"]')
    .waitFor({ state: 'attached' });
  await page.locator('#seek').fill('1:20');
  await page.locator('#seek-form button').click();
  await page
    .frameLocator('#embed iframe')
    .locator('[data-late="yes"]')
    .waitFor({ state: 'attached' });
  assert.equal(sdkLoads, 1);
  assert.notEqual(
    new URL(
      page
        .frames()
        .find((f) => f.url().endsWith('/mixtape_device.html'))
        .url(),
    ).origin,
    new URL(base).origin,
  );
  await page.locator('#disable-player').click();
  assert.equal(await page.locator('#embed iframe').count(), 0);
}
