export async function run({ page, context, base, assert }) {
  await page.goto(base + '/open-when/');
  await page.locator('#title').fill('Fictional postcard');
  await page.locator('#body-text').fill('A synthetic message for the UI check.');
  await page.getByRole('button', { name: 'Save envelope' }).click();
  await page.getByRole('button', { name: 'Send envelope' }).click();
  await page.locator('#protect').check();
  await page.locator('#pass').fill('fictional browser phrase');
  await page.locator('#copy').click();
  await page.locator('#link').waitFor();
  const url = await page.locator('#link').inputValue();
  assert.match(url, /#sealed=/);
  const receiver = await context.newPage();
  await receiver.goto(url);
  await receiver.getByLabel('Passphrase', { exact: true }).fill('fictional browser phrase');
  await receiver.getByRole('button', { name: 'Unlock invitation' }).click();
  await receiver.getByRole('button', { name: 'Keep in my letterbox' }).click();
  await receiver.locator('#box').selectOption('received');
  await receiver.getByRole('button', { name: 'Open letter' }).click();
  assert.equal(
    await receiver.locator('#read-body').textContent(),
    'A synthetic message for the UI check.',
  );
}
