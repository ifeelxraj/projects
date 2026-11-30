export async function run({ page, base, assert }) {
  await page.goto(base + '/date-night/');
  await page.getByRole('button', { name: 'Plan this idea' }).click();
  assert.ok(await page.locator('#title').inputValue());
  await page.locator('#title').fill('Fictional tea date');
  await page.locator('#home-zone').fill('UTC');
  await page.locator('#away-zone').fill('Asia/Kolkata');
  await page.locator('#when').fill('2090-12-01T21:00');
  await page.locator('#preview').filter({ hasText: '2090-12-02 02:30' }).waitFor();
  await page.getByRole('button', { name: 'Save date' }).click();
  await page
    .locator('#agenda')
    .getByRole('heading', { name: 'Fictional tea date' })
    .waitFor();
  await page.getByRole('button', { name: 'Mark complete' }).click();
  await page.locator('#tray').selectOption('done');
  await page.getByRole('button', { name: 'Mark planned' }).waitFor();
}
