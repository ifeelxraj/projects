export async function run({ page, base, assert }) {
  await page.goto(base + '/petal-diary/');
  await page.evaluate(() =>
    localStorage.setItem('between-us:petal-diary:v1', 'damaged-test-value'),
  );
  await page.reload();
  await page.locator('#status').filter({ hasText: 'not been overwritten' }).waitFor();
  await page.locator('#note').fill('Synthetic draft');
  await page.getByRole('button', { name: 'Save my day' }).click();
  assert.equal(
    await page.evaluate(() => localStorage.getItem('between-us:petal-diary:v1')),
    'damaged-test-value',
  );
  await page.locator('summary').filter({ hasText: 'Device backup' }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Erase this space on this device' }).click();
  await page.locator('#day-title').filter({ hasText: /\d/ }).waitFor();
  assert.equal(await page.locator('#note').inputValue(), '');
}
