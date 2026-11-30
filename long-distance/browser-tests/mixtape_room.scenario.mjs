export async function run({ page, context, base, assert }) {
  await page.goto(base + '/mixtape/');
  await page.locator('#create').click();
  await page.locator('#room').waitFor();
  const invitation = page.url();
  assert.match(invitation, /#room=/);
  const partner = await context.newPage();
  await partner.goto(invitation);
  await partner.getByRole('button', { name: 'Join their room' }).click();
  await partner.locator('#room').waitFor();
  await page.locator('#song-url').fill('https://youtu.be/abcdefghijk');
  await page.locator('#song-label').fill('Across the miles');
  await page.getByRole('button', { name: 'Add to our mixtape' }).click();
  await partner.locator('#current-title').filter({ hasText: 'Across the miles' }).waitFor();
  await partner.locator('#play').click();
  await partner.locator('#pause:enabled').waitFor();
  assert.ok(await partner.locator('#play').isDisabled());
  await partner.locator('#end-room').click();
  await partner.locator('#confirm-end').click();
  await partner.locator('#lobby').waitFor();
  await page.locator('#lobby').waitFor();
}
