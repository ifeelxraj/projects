export async function run({ page, base, assert }) {
  await page.goto(base + '/petal-diary/');
  await page.locator('summary').filter({ hasText: 'Device backup' }).click();
  const input = page.locator('#backup input[type=file]');
  const value = [{ date: '2030-01-01', flow: 'light', note: 'A fictional backup' }];
  await input.setInputFiles({
    name: 'sample.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ space: 'petal-diary', version: 1, value })),
  });
  await page.getByText('Ready to restore: 1 entries').waitFor();
  assert.equal(await page.locator('#history').getByText('A fictional backup').count(), 0);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Replace with reviewed backup' }).click();
  await page.locator('#history').getByText('A fictional backup').waitFor();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Erase this space on this device' }).click();
  await page.locator('#status').filter({ hasText: 'erased' }).waitFor();
  assert.equal(await page.locator('#history').getByText('A fictional backup').count(), 0);
}
