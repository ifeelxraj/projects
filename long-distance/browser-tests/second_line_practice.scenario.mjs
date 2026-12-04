import { manualClipboard } from './between_us_postcards.fixture.mjs';

// Shared by the served page and the standalone file with the network disabled.
export async function practiceFlow(page, assert) {
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  await page.getByLabel('Your time zone').selectOption('America/New_York');
  await page.getByLabel('First window on your clock').fill('2030-03-10T02:30');
  await page.locator('#prepare').click();
  assert.match(await page.getByRole('alert').innerText(), /skips/);
  await page.getByLabel('First window on your clock').fill('2030-11-03T01:30');
  await page.locator('#prepare').click();
  assert.match(await page.getByRole('alert').innerText(), /twice/);
  await page.getByLabel('Which occurrence?').selectOption({ index: 2 });
  await page.locator('#prepare').click();
  assert.match(await page.locator('#sheet').innerText(), /UTC−05:00/);
  await click('Copy JSON');
  const card = JSON.parse(await page.locator('#copy-fallback').inputValue());
  assert.equal(card.start, Date.UTC(2030, 10, 3, 6, 30));
  await page
    .getByRole('navigation', { name: 'Field guide sections' })
    .locator('a[href="#drill"]')
    .click();
  await page.getByLabel('Practice scene').selectOption('sign-in');
  await page.getByLabel('What happens on the known route?').selectOption('no-answer');
  const answer = async (key) => {
    const b = page.locator(`[data-answer="${key}"]`);
    await b.focus();
    await page.keyboard.press('Enter');
  };
  await answer('rush');
  assert.match(await page.locator('#drill-feedback').innerText(), /Do not approve/);
  assert.match(await page.locator('#drill-step').textContent(), /1 \/ 3/);
  for (const key of ['hold', 'independent', 'wait']) await answer(key);
  assert.equal(await page.locator('.debrief li').count(), 3);
  assert.match(await page.locator('.debrief').innerText(), /still unconfirmed/);
  await page.getByLabel('Coaching goal').selectOption('waiting');
  await page.getByLabel('Response language').selectOption('hinglish');
  await click('Preview fictional brief');
  await click('Copy fictional brief');
  const brief = await page.getByLabel('Brief to copy').inputValue();
  assert.match(brief, /Hinglish/);
  assert.match(brief, /3 of 3 decisions completed\. Decisions revisited: Pause the change/);
  assert.doesNotMatch(brief, /2030|New_York|second-line\/plan-1/);
  assert.ok(!brief.includes(card.id));
  assert.equal(
    await page
      .getByLabel('Brief to copy')
      .evaluate((f) => f.selectionEnd - f.selectionStart),
    brief.length,
  );
  const box = page.getByLabel('Recommendation JSON');
  await box.fill(
    '{"format":"second-line/drill-1","scene":"new-contact","outcome":"not-requested","extra":"fictional test"}',
  );
  await click('Check recommendation');
  assert.equal(await page.locator('#coach-apply').isDisabled(), true);
  assert.match(await page.locator('#reply-note').innerText(), /Leave out all other fields/);
  await click('Load local sample');
  await click('Check recommendation');
  assert.match(await page.locator('#reply-note').innerText(), /The changed booking/);
  assert.equal(await page.getByLabel('Practice scene').inputValue(), 'sign-in');
  const raw = await box.inputValue();
  await box.fill(raw + ' ');
  assert.equal(await page.locator('#coach-apply').isDisabled(), true);
  await click('Check recommendation');
  await click('Start reviewed round');
  assert.equal(await page.getByLabel('Practice scene').inputValue(), 'travel-change');
  assert.match(await page.locator('#drill-step').textContent(), /1 \/ 3/);
  assert.equal(await page.locator('#brief-box').isVisible(), false);
  assert.equal(await page.locator('#plan-badge').textContent(), 'Prepared');
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    true,
  );
  await click('Copy JSON');
  assert.equal(JSON.parse(await page.locator('#copy-fallback').inputValue()).id, card.id);
}
export async function run({ page, base, assert }) {
  await page.setViewportSize({ width: 320, height: 720 });
  await manualClipboard(page);
  await page.clock.setFixedTime(new Date('2030-01-02T12:00:00Z'));
  const staticPaths = new Set([
    '/second-line/',
    '/second-line/second_line_desk.css',
    '/second-line/second_line_switchboard.svg',
    ...[
      'cards',
      'cases',
      'coach',
      'coach_ui',
      'desk',
      'drill_ui',
      'exchange',
      'plan',
      'rehearsal',
    ].map((k) => `/second-line/second_line_${k}.mjs`),
    '/shared/between_us_base.css',
    ...['dates', 'dom', 'files', 'ical', 'share'].map((k) => `/shared/between_us_${k}.mjs`),
    '/date-night/date_night_zones.mjs',
    '/common-hours/common_hours_windows.mjs',
  ]);
  let interacting = false;
  const unexpected = [];
  page.on('request', (r) => {
    if (!/^https?:/.test(r.url())) return;
    const url = new URL(r.url()),
      local = url.origin === base,
      known = staticPaths.has(url.pathname);
    if (
      interacting ||
      !local ||
      r.method() !== 'GET' ||
      !known ||
      url.search ||
      r.postData() !== null
    ) {
      // Only vetted static names (never an arbitrary URL, query, card or header) in CI diagnostics.
      const safe = `${interacting ? 'interaction' : 'initial load'}, ${local ? 'same origin' : 'other origin'}, ${known ? url.pathname : 'unlisted resource'}, ${url.search ? 'query present' : 'no query'}`;
      unexpected.push(safe);
      if (process.env.GITHUB_ACTIONS === 'true')
        console.error('::error title=Unexpected field guide request::' + safe);
    }
  });
  await page.goto(base + '/second-line/');
  await page.locator('#drill-q').getByText('What can wait?').waitFor();
  await page.waitForLoadState('networkidle');
  interacting = true;
  await practiceFlow(page, assert);
  assert.deepEqual(
    unexpected,
    [],
    'only static assets at boot and no HTTP while planning, rehearsing or reviewing a recommendation',
  );
}
