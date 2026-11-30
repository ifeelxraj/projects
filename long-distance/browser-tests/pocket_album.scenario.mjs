export async function run({ page, base, assert }) {
  await page.goto(base + '/pocket-album/');
  const pixels = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 80;
    c.height = 60;
    const x = c.getContext('2d');
    x.fillStyle = '#c48290';
    x.fillRect(0, 0, 80, 60);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#file').setInputFiles({
    name: 'fictional-color.png',
    mimeType: 'image/png',
    buffer: Buffer.from(pixels, 'base64'),
  });
  await page.locator('#caption').fill('Test color swatch');
  await page.locator('#alt').fill('A rose rectangle');
  await page.getByRole('button', { name: 'Save memory' }).click();
  await page.locator('#gallery').getByRole('img', { name: 'A rose rectangle' }).waitFor();
  await page.getByRole('button', { name: 'View photo' }).click();
  assert.equal(await page.locator('#view-caption').textContent(), 'Test color swatch');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.reload();
  await page.locator('#gallery').getByRole('img', { name: 'A rose rectangle' }).waitFor();
}
