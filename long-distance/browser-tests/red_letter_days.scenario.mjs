export async function run({ page, base, assert }) {
  await page.goto(base + '/red-letter-days/');
  await page.locator('#title').fill('Fictional reunion');
  await page.locator('#date').fill('2030-03-04');
  await page.locator('#repeat').selectOption('yearly');
  await page.getByRole('button', { name: 'Save milestone' }).click();
  await page
    .locator('#upcoming')
    .getByText(/Fictional reunion/)
    .waitFor();
  const pending = page.waitForEvent('download');
  await page.locator('#export-ics').click();
  assert.equal((await pending).suggestedFilename(), 'our-next-dates.ics');
  await page.reload();
  await page
    .locator('#story')
    .getByRole('heading', { name: 'Fictional reunion' })
    .waitFor();
}
