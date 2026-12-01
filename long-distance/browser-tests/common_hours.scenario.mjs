import { readFile } from 'node:fs/promises';
import { manualClipboard, cardFrom, phone } from './between_us_postcards.fixture.mjs';
export async function run({ page, newContext, base, assert }) {
  await manualClipboard(page);
  const ctx = await newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    }),
    partner = await ctx.newPage();
  await manualClipboard(partner);
  for (const p of [page, partner])
    await p.clock.setFixedTime(new Date('2030-01-06T12:00:00Z'));
  await page.goto(base + '/common-hours/');
  async function monday(p, z, from, to) {
    await p.locator('#mine-zone').fill(z);
    const weekdays = p
      .getByRole('group', { name: 'Your hours', exact: true })
      .getByRole('checkbox');
    assert.equal(await weekdays.count(), 7);
    for (let i = 1; i < 7; i++) await weekdays.nth(i).uncheck();
    await p.locator('#mine-from').fill(from);
    await p.locator('#mine-to').fill(to);
  }
  await monday(page, 'UTC', '16:00', '19:00');
  const routine = await cardFrom(page, page.locator('#copy'), page.locator('#fallback'));
  await partner.goto(routine);
  await partner
    .locator('#status')
    .filter({ hasText: 'Their weekly hours filled in' })
    .waitFor();
  assert.equal(await partner.locator('#theirs-zone').inputValue(), 'UTC');
  await monday(partner, 'Asia/Kathmandu', '22:00', '23:30');
  await partner.locator('#first').fill('2030-01-07');
  await partner.locator('#minutes').selectOption('60');
  await partner.getByRole('button', { name: 'Find our full windows' }).click();
  const win = partner.locator('#results article');
  assert.equal(await win.count(), 1);
  await win.getByRole('combobox').selectOption({ label: 'At the end' });
  assert.match(await win.locator('.hours-offer').innerText(), /22:30.*UTC\+05:45/);
  const link = await cardFrom(
    partner,
    win.getByRole('button', { name: 'Copy one-call invite' }),
    win.getByRole('textbox', { name: 'One-call invite to copy' }),
  );
  assert.ok(link.startsWith(base + '/date-night/#date='));
  const download = partner.waitForEvent('download');
  await win.getByRole('button', { name: 'Download call .ics' }).click();
  assert.match(
    await readFile(await (await download).path(), 'utf8'),
    /DTSTART:20300107T164500Z/,
  );
  await page.goto(link);
  await page.locator('#arrival').getByRole('heading', { name: 'Our call' }).waitFor();
  assert.match(
    await page.locator('#arrival').innerText(),
    /2030-01-07 16:45 · UTC · 60 minutes/,
  );
  assert.equal(
    await page.locator('#agenda').getByRole('heading', { name: 'Our call' }).count(),
    0,
  );
  await page.getByRole('button', { name: 'Keep this plan' }).click();
  await page.locator('#agenda').getByRole('heading', { name: 'Our call' }).waitFor();
  await partner.locator('#minutes').selectOption('120');
  assert.equal(await win.count(), 0);
  await partner.getByRole('button', { name: 'Find our full windows' }).click();
  await partner.locator('#summary').filter({ hasText: 'No full call fits' }).waitFor();
}
