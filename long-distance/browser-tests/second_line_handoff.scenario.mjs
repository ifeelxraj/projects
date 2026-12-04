import { readFile } from 'node:fs/promises';
import { manualClipboard, cardFrom, phone } from './between_us_postcards.fixture.mjs';

async function download(p, button) {
  const [receipt] = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: button, exact: true }).click(),
  ]);
  return {
    name: receipt.suggestedFilename(),
    body: await readFile(await receipt.path(), 'utf8'),
  };
}
export async function run({ page, newContext, base, assert }) {
  await manualClipboard(page);
  const other = await phone(newContext),
    url = base + '/second-line/';
  for (const p of [page, other]) {
    await p.clock.setFixedTime(new Date('2030-01-02T12:00:00Z'));
    const response = await p.goto(url);
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-security-policy'], /connect-src 'none'/);
  }
  const mail = (p) => p.getByRole('button', { name: 'Open a plan or reply' }).click();
  async function paste(p, raw) {
    await p.locator('#mail-raw').fill(raw);
    await p.getByRole('button', { name: 'Check card' }).click();
  }
  await page.getByLabel('Your time zone').selectOption('Asia/Kolkata');
  await page.getByLabel('Their time zone').selectOption('Pacific/Auckland');
  await page.getByLabel('First window on your clock').fill('2030-01-08T23:45');
  await page.getByRole('button', { name: 'Prepare plan' }).click();
  assert.equal(await page.locator('#sheet .slot').count(), 2);
  assert.match(await page.locator('#sheet').innerText(), /2030-01-09/);
  const copied = await cardFrom(
      page,
      page.locator('#plan-copy'),
      page.locator('#copy-fallback'),
    ),
    plan = await download(page, 'Download plan card');
  assert.equal(plan.name, 'second-line.plan.json');
  assert.deepEqual(JSON.parse(copied), JSON.parse(plan.body));
  await page.getByLabel('Their time zone').selectOption('Asia/Kathmandu');
  assert.match(await page.locator('#sheet').innerText(), /UTC\+05:45/);
  assert.equal((await download(page, 'Download plan card')).body, plan.body);
  const cal = await download(page, 'Calendar .ics');
  assert.equal(cal.name, 'second-line.ics');
  assert.match(cal.body, /DTSTART:20300108T190000Z/);
  await other.getByLabel('Your time zone').selectOption('Pacific/Auckland');
  await mail(other);
  await other.locator('#mail-file').setInputFiles({
    name: plan.name,
    mimeType: 'application/json',
    buffer: Buffer.from(plan.body),
  });
  await other.getByText('Valid plan. Your own plan has not changed.').waitFor();
  assert.match(await other.locator('#mail-times').innerText(), /2030-01-09 07:15/);
  assert.equal(await other.locator('#plan-badge').textContent(), 'Not prepared');
  await other.getByLabel('Your choice').selectOption('backup');
  const reply = await download(other, 'Download reply');
  assert.equal(reply.name, 'second-line.reply.json');
  await other.clock.setFixedTime(new Date('2030-01-08T19:00:00Z'));
  await other.getByRole('button', { name: 'Download reply' }).click();
  assert.match(await other.locator('#mail-message').innerText(), /future window/);
  assert.equal(await other.getByLabel('Your choice').inputValue(), 'pass');
  assert.equal(
    await other
      .locator('#mail-choice option[value=backup]')
      .evaluate((option) => option.disabled),
    true,
  );
  await other.keyboard.press('Escape');
  assert.equal(await other.locator('#mail-dialog').isVisible(), false);
  await page.reload();
  await mail(page);
  await paste(page, reply.body);
  await page.getByText('Reopen your original plan first, then check this reply.').waitFor();
  await paste(page, plan.body);
  await page.getByRole('button', { name: 'Reopen as my original plan' }).click();
  await mail(page);
  await paste(page, reply.body);
  assert.match(
    await page.locator('#mail-message').innerText(),
    /Matching appointment details · Backup window/,
  );
  const wrong = JSON.parse(reply.body);
  wrong.plan.gap = 120;
  await paste(page, JSON.stringify(wrong));
  assert.match(await page.locator('#mail-message').innerText(), /does not match/);
  assert.doesNotMatch(
    await page.locator('#mail-state').innerText(),
    /Matching appointment details/,
  );
  await page.keyboard.press('Escape');
  await page.getByLabel('Call length').selectOption('30');
  assert.equal(await page.locator('#plan-out').isDisabled(), true);
  assert.equal(await page.locator('#copy-fallback').inputValue(), '');
  await other.reload();
  assert.equal(await other.locator('#plan-badge').textContent(), 'Not prepared');
  assert.equal(await other.evaluate(() => localStorage.length + sessionStorage.length), 0);
}
