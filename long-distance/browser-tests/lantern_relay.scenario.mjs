import { manualClipboard, cardFrom, phone } from './between_us_postcards.fixture.mjs';
export async function run({ page, newContext, base, assert }) {
  await manualClipboard(page);
  await page.goto(base);
  await page.getByRole('link', { name: /Pass a constellation/ }).click();
  await page.getByRole('heading', { name: 'Moon’s switchboard' }).waitFor();
  assert.equal(await page.locator('#bank button:enabled').count(), 6);
  assert.equal(await page.locator('#bank button:disabled').count(), 6);
  const copy = (p) => cardFrom(p, p.locator('#copy'), p.locator('#fallback'));
  await page.getByText('Which lamps do my switches change?', { exact: true }).click();
  assert.equal(await page.locator('#legend li').count(), 6);
  const initial = await page.locator('#lights').innerText();
  await page.getByRole('button', { name: /^Moon switch 1:/ }).click();
  assert.notEqual(await page.locator('#lights').innerText(), initial);
  await page.getByRole('button', { name: 'Undo my last switch' }).click();
  assert.equal(await page.locator('#lights').innerText(), initial);
  await copy(page);
  async function solveMyHalf(p, seat) {
    for (let n = 0; n <= 6; n++) {
      await p.getByRole('button', { name: 'A clue for my seat' }).click();
      const text = await p.locator('#clue').innerText(),
        m = text.match(new RegExp(`Try ${seat} switch (\\d+)`));
      if (!m) {
        assert.match(text, /Your switches are ready|Every lamp matches/);
        return;
      }
      const key = p.getByRole('button', { name: new RegExp(`^${seat} switch ${m[1]}:`) });
      await key.focus();
      await key.press('Space');
      assert.ok(await key.evaluate((e) => document.activeElement === e));
      assert.ok(await p.locator('#fallback').isHidden());
    }
    assert.fail('Seat never finished');
  }
  await solveMyHalf(page, 'Moon');
  const pressed = await page.locator('#bank [aria-pressed="true"]').count();
  await page.locator('a.skip').focus();
  await page.keyboard.press('Enter');
  assert.ok(page.url().endsWith('#main'));
  assert.equal(await page.locator('#bank [aria-pressed="true"]').count(), pressed);
  const sent = await copy(page),
    friend = await phone(newContext);
  assert.ok(sent.startsWith(base + '/lantern-relay/#pass='));
  await friend.goto(sent);
  await friend.getByRole('heading', { name: 'Sun’s switchboard' }).waitFor();
  assert.ok(await friend.locator('#undo').isDisabled());
  await solveMyHalf(friend, 'Sun');
  await friend.locator('#solved').waitFor();
  assert.equal(await friend.locator('#progress').innerText(), '12 / 12 lamps match');
  assert.ok(await page.locator('#solved').isHidden());
  await page.goto(await copy(friend));
  await page.locator('#solved').waitFor();
  await page.locator('#reset').click();
  assert.ok(await page.locator('#solved').isHidden());
  await page.goto(base + '/lantern-relay/#pass=v8.bad');
  await page.locator('#status[data-kind="error"]').waitFor();
  assert.equal(await page.locator('#bank [aria-pressed="true"]').count(), 0);
}
