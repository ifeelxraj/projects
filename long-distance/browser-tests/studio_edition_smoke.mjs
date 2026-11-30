// Run against a generated standalone edition, not a mock of the builder.
import { chromium } from 'playwright-core';
import { readdir, readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { fieldwork } from './studio_fieldwork_scenario.mjs';

const folders = process.argv.slice(2);
if (!folders.length) {
  const editions = (await readdir('nightly'))
    .filter((x) => /^\d{4}-\d\d-\d\d$/.test(x))
    .sort();
  if (!editions.length) {
    console.log('No published studio edition yet.');
    process.exit(0);
  }
  folders.push(join('nightly', editions.at(-1)));
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--disable-gpu', '--disable-dev-shm-usage'],
});
try {
  for (const folder of folders) {
    const dir = resolve(folder),
      url = pathToFileURL(join(dir, 'index.html')).href;
    const meta = JSON.parse(await readFile(join(dir, 'edition.json'), 'utf8'));
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const errors = [];
    ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
    await ctx.route(/^https?:/, (r) => {
      errors.push(`Unnecessary network request: ${r.request().url()}`);
      return r.abort();
    });
    const page = await ctx.newPage();
    await page.goto(url);
    await page.getByRole('heading', { name: meta.name, exact: true }).waitFor();
    const cards = await page.evaluate(() => globalThis.NightCards);
    assert.ok(cards.length > 0);
    const i = cards.length - 1,
      card = cards[i];
    await page.locator('#deck').selectOption(String(i));
    await page.getByRole('heading', { name: card.title, exact: true }).waitFor();
    assert.ok(page.url().endsWith(`#card-${i + 1}`) || i === 0);
    await page.getByRole('button', { name: 'Get a hint' }).click();
    assert.match(await page.locator('#status').innerText(), /Hint|starting board/);
    if (meta.format === 2) {
      await fieldwork(page, meta, card);
    } else if (['planner', 'agenda'].includes(meta.kind)) {
      if (meta.kind === 'agenda')
        assert.equal(await page.locator('#run-sheet li').count(), meta.rules.rounds.length);
      const fields = page.locator('#fields input');
      for (let n = 0; n < 3; n++)
        await fields.nth(n).fill(String(meta.rules.example.values[n]));
      await page.getByRole('button', { name: 'Calculate', exact: true }).click();
      assert.match(
        await page.locator('#estimate').innerText(),
        new RegExp(meta.rules.outputs[0].label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      );
      for (let n = 0; n < 3; n++)
        await page.locator('#board select').nth(n).selectOption(String(card.answer[n]));
      await page.getByRole('button', { name: 'Check our plan', exact: true }).click();
    } else {
      const moves = page.locator('#moves button');
      await moves.nth(card.answer[0]).click();
      await page.getByRole('button', { name: 'Undo move' }).click();
      for (const move of card.answer) await moves.nth(move).click();
    }
    assert.match(await page.locator('#status').innerText(), /Solved together|Case solved/);
    await page.getByRole('button', { name: 'Start again' }).click();
    assert.doesNotMatch(
      await page.locator('#status').innerText(),
      /Solved together|Case solved/,
    );
    const friend = await ctx.newPage();
    await friend.goto(`${url}#card-${i + 1}`);
    await friend.getByRole('heading', { name: card.title, exact: true }).waitFor();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'mobile deck overflows',
    );
    assert.deepEqual(errors, []);
    console.log(
      `Browser passed: calculate/play, solve, reset and reopen ${meta.name}, activity ${i + 1}.`,
    );
    await ctx.close();
  }
} finally {
  await browser.close();
}
