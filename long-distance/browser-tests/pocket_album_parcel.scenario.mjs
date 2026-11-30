import { readFile } from 'node:fs/promises';

export async function run({ page, base, assert }) {
  await page.goto(base + '/pocket-album/');
  await page.locator('#album-name').fill('A fictional visit');
  await page.getByRole('button', { name: 'Create album' }).click();
  await page.locator('#gallery-heading').filter({ hasText: 'A fictional visit' }).waitFor();
  const pending = page.waitForEvent('download');
  await page.locator('#send').click();
  const path = await (await pending).path();
  const bytes = await readFile(path);
  await page
    .locator('#parcel-file')
    .setInputFiles({ name: 'parcel.json', mimeType: 'application/json', buffer: bytes });
  await page.locator('#parcel-info').filter({ hasText: 'A fictional visit' }).waitFor();
  assert.equal(await page.locator('#album option').count(), 2);
  await page.locator('#receive').click();
  await page.locator('#album option').nth(2).waitFor({ state: 'attached' });
}
