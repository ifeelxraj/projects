import { manualClipboard, cardFrom, phone } from './between_us_postcards.fixture.mjs';
export async function run({ page, newContext, base, assert }) {
  await manualClipboard(page);
  await page.goto(base + '/sidewalk-post/');
  await page.locator('#trail').selectOption('Shape study');
  await page.locator('#first').selectOption('shape-signature');
  assert.match(
    await page.locator('#preview').innerText(),
    /Shape signature → Circle census → Unexpected zigzag/,
  );
  await page.locator('#start').click();
  const stampAll = async (p, seat) => {
    const tabs = p.locator('#tabs button');
    assert.equal(await tabs.count(), 3);
    for (let i = 0; i < 3; i++) {
      await tabs.nth(i).click();
      assert.ok((await p.locator('#inside').innerText()).length > 25);
      await p.getByRole('button', { name: `Add my ${seat} stamp` }).click();
      await p.getByRole('button', { name: `Remove my ${seat} stamp` }).waitFor();
    }
  };
  await stampAll(page, 'blue');
  const copy = (p) => cardFrom(p, p.locator('#copy'), p.locator('#fallback')),
    sent = await copy(page),
    partner = await phone(newContext);
  await partner.goto(sent);
  await partner.getByRole('heading', { name: 'Shape signature' }).waitFor();
  assert.match(await partner.locator('#stamps').innerText(), /Blue: stamped/);
  await stampAll(partner, 'gold');
  await partner.locator('#total').filter({ hasText: 'shared walk is complete' }).waitFor();
  await page.goto(await copy(partner));
  await page.locator('#total').filter({ hasText: 'shared walk is complete' }).waitFor();
  await partner.reload();
  await partner.getByRole('button', { name: 'Add my gold stamp' }).waitFor();
  assert.match(await partner.locator('#total').innerText(), /0 of 3/);
  assert.equal(await partner.evaluate(() => localStorage.length), 0);
}
