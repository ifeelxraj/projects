export async function run({ page, base, assert }) {
  await page.goto(base);
  await page.getByRole('link', { name: /Mixtape for Two/ }).waitFor();
  await page.getByRole('button', { name: 'Care', exact: true }).click();
  assert.equal(await page.locator('#space-list a').count(), 1);
  await page.locator('#space-list a').click();
  assert.match(await page.title(), /Petal Diary/);
  await page.getByRole('link', { name: '← All spaces' }).click();
  await page.getByRole('button', { name: 'All spaces' }).waitFor();
}
