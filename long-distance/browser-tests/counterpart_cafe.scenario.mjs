import { manualClipboard, cardFrom, phone } from './between_us_postcards.fixture.mjs';
export async function run({ page, newContext, base, assert }) {
  await manualClipboard(page);
  await page.goto(base + '/counterpart-cafe/');
  await page.locator('#cafe').selectOption('skylight-terrace');
  await page.locator('#ticket').selectOption('skylight-terrace-last-lantern');
  const link = await cardFrom(page, page.locator('#copy'), page.locator('#fallback')),
    partner = await phone(newContext);
  await partner.goto(link);
  await partner.getByRole('heading', { name: 'Kitchen slip', exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Counter slip', exact: true }).waitFor();
  async function pencil(p) {
    await p.locator('#possibles-title').click();
    return p.locator('#possibles li').allTextContents();
  }
  const a = await pencil(page),
    b = await pencil(partner),
    both = a.filter((x) => b.includes(x));
  assert.ok(a.length >= 3 && b.length >= 3);
  assert.equal(both.length, 1);
  async function guess(p, order) {
    for (const [i, label] of order.split(' + ').entries())
      await p.locator('#pick-' + i).selectOption({ label });
    await p.getByRole('button', { name: 'Ring up order' }).click();
    return p.locator('#score').innerText();
  }
  assert.match(
    await guess(
      page,
      a.find((x) => !b.includes(x)),
    ),
    /other one does not/,
  );
  assert.match(await guess(partner, both[0]), /Order up!/);
  assert.doesNotMatch(await page.locator('#score').innerText(), /Order up!/);
  assert.match(await guess(page, both[0]), /Order up!/);
  await page.locator('#swap').click();
  await page.getByRole('heading', { name: 'Kitchen slip' }).waitFor();
  assert.equal(await page.locator('#score').innerText(), '');
  assert.ok(await page.locator('#fallback').isHidden());
}
