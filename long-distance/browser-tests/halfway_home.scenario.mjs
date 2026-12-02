import { manualClipboard, cardFrom, phone } from './between_us_postcards.fixture.mjs';
import { lookup } from '../halfway-home/halfway_home_atlas.mjs';
import { bearings, signal, where } from '../halfway-home/halfway_home_signals.mjs';
import { cue } from '../halfway-home/halfway_home_guide.mjs';

// Exercise the last route and the real fragment + clipboard fallback across two isolated devices.
export async function run({ page, base, newContext, assert }) {
  const partner = await phone(newContext),
    route = lookup('summit-24');
  const link = (p) => cardFrom(p, p.locator('#copy-turn'), p.locator('#turn-link'));
  await manualClipboard(page);
  await page.goto(base + '/halfway-home/?unused=not-a-room');
  await page.locator('#pace').selectOption('short');
  assert.equal(await page.locator('#route option').count(), 8);
  await page.getByText('Know the route code?').click();
  await page.locator('#route-code').fill('Summit 24');
  await page.getByRole('button', { name: 'Open code', exact: true }).click();
  assert.equal(await page.locator('#line-title').textContent(), route.label);
  assert.equal(await page.locator('#pace').inputValue(), 'all');
  assert.equal(await page.locator('#grid li').count(), 16);
  assert.equal(await page.locator('#location').textContent(), where(route, route.start, 0));
  const first = cue(route, route.start).next,
    arrow = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'][first];
  const after = signal(route, route.start, first);
  await page.locator('#map-card').press(arrow);
  assert.equal(await page.locator('#location').textContent(), where(route, after, 0));
  await page.locator('#undo').click();
  assert.equal(await page.locator('#location').textContent(), where(route, route.start, 0));
  await page.getByRole('button', { name: `Send ${bearings[first]}`, exact: true }).click();
  const mail = await link(page);
  assert.equal(new URL(mail).search, '');
  assert.equal(new URL(mail).pathname, '/halfway-home/');
  await partner.goto(mail);
  assert.equal(await partner.locator('#location').textContent(), where(route, after, 1));
  assert.equal(await partner.locator('#undo').isDisabled(), true);
  assert.equal(
    await partner.locator('#stamps').textContent(),
    'No routes stamped on this device.',
  );
  await partner.setViewportSize({ width: 320, height: 720 });
  assert.equal(
    await partner.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
    'fits a 320-pixel viewport',
  );
  let pair = after;
  for (let n = 1; n < route.par; n++) {
    const hint = cue(route, pair);
    await partner.locator('#cue').click();
    assert.match(
      await partner.locator('#cue-text').textContent(),
      new RegExp(`Try ${bearings[hint.next]}`),
    );
    await partner
      .getByRole('button', { name: `Send ${bearings[hint.next]}`, exact: true })
      .click();
    pair = signal(route, pair, hint.next);
  }
  assert.equal(pair, route.goal);
  await partner.locator('#arrival').waitFor({ state: 'visible' });
  assert.equal(await partner.locator('#signals button:disabled').count(), 4);
  await partner.locator('#stamp').click();
  assert.match(await partner.locator('#stamps').textContent(), /^1 of 288/);
  const arrival = await link(partner);
  await page.goto(arrival);
  await page.locator('#arrival').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#turn-link').isHidden(), true);
  assert.equal(await page.locator('#location').textContent(), where(route, route.goal, 0));
  assert.equal(
    await page.locator('#stamps').textContent(),
    'No routes stamped on this device.',
  );
  await page.goto(base + '/halfway-home/#journey=broken');
  await page.locator('#status[data-kind=error]').waitFor();
  assert.equal(await page.locator('#location').textContent(), where(route, route.goal, 0));
  await partner.reload();
  assert.equal(
    await partner.locator('#location').textContent(),
    where(route, after, 1),
    'reopening the ticket restores only that snapshot',
  );
  assert.match(await partner.locator('#stamps').textContent(), /^1 of 288/);
  partner.once('dialog', (dialog) => dialog.accept());
  await partner.locator('#erase').click();
  assert.equal(
    await partner.locator('#stamps').textContent(),
    'No routes stamped on this device.',
  );
}
