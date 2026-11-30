export async function run({ page, context, base, assert }) {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  await page.goto(base + '/red-letter-days/');
  await page.locator('#title').fill('A fictional first');
  await page.locator('#date').fill('2032-02-29');
  await page.locator('#note').fill('A synthetic private note');
  await page.getByRole('button', { name: 'Save milestone' }).click();
  await page.getByRole('button', { name: 'Share date' }).click();
  await page.locator('#status').filter({ hasText: 'postcard prepared' }).waitFor();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const receiver = await context.browser().newContext();
  try {
    const other = await receiver.newPage();
    await other.goto(link);
    await other.getByRole('button', { name: 'Add to my calendar' }).waitFor();
    assert.equal(await other.locator('#story h3').count(), 0);
    await other.getByRole('button', { name: 'Add to my calendar' }).click();
    await other.locator('#story h3').filter({ hasText: 'A fictional first' }).waitFor();
    assert.equal(await other.getByText('A synthetic private note').count(), 0);
  } finally {
    await receiver.close();
  }
}
