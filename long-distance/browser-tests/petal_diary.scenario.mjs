export async function run({ page, base, assert }) {
  const writes = [];
  page.on('request', (r) => {
    if (!['GET', 'HEAD'].includes(r.method())) writes.push(r.url());
  });
  await page.goto(base + '/petal-diary/');
  await page.locator('#day-title').filter({ hasText: /\d/ }).waitFor();
  await page.locator('#flow').selectOption('light');
  await page.locator('#note').fill('A fictional note for a browser test');
  await page.getByRole('button', { name: 'Save my day' }).click();
  await page.locator('#status').filter({ hasText: 'Saved on this device' }).waitFor();
  await page.reload();
  await page.locator('#history').getByText('A fictional note for a browser test').waitFor();
  assert.equal(await page.locator('#flow').inputValue(), 'light');
  assert.match(await page.locator('#note').inputValue(), /fictional note/);
  assert.deepEqual(writes, []);
}
