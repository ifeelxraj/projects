import { coachDesk } from './second_line_coach_ui.mjs';
import { drillDesk } from './second_line_drill_ui.mjs';
import { exchangeDesk } from './second_line_exchange.mjs';
import { el } from '../shared/between_us_dom.mjs';
import { localZone, wall } from '../date-night/date_night_zones.mjs';
import {
  channels,
  lengths,
  gaps,
  clocks,
  idFor,
  occurrences,
  schedule,
} from './second_line_plan.mjs';
const $ = (id) => document.getElementById(id);
const options = (s, rows, value) => {
  s.replaceChildren(...Array.from(rows, ([k, t]) => el('option', { value: k }, t)));
  s.value = value;
};
const system = localZone(),
  zones = [
    ...new Set([
      system,
      'UTC',
      'Asia/Kolkata',
      'Asia/Kathmandu',
      'Europe/London',
      'America/New_York',
      'Pacific/Auckland',
      ...(Intl.supportedValuesOf?.('timeZone') ?? []),
    ]),
  ].sort();
for (const [id, z] of [
  ['home-zone', system],
  ['away-zone', system === 'Asia/Kolkata' ? 'Europe/London' : 'Asia/Kolkata'],
])
  options(
    $(id),
    zones.map((z) => [z, z]),
    z,
  );
options(
  $('length'),
  lengths.map((v) => [v, v + ' minutes']),
  15,
);
options(
  $('gap'),
  gaps.map((v) => [v, v + ' minutes']),
  30,
);
options($('channel'), channels, 'saved-call');
$('local-time').value = wall(Date.now() + 86400000, system).slice(0, 10) + 'T19:30';
let current = null;
const sync = exchangeDesk({
  $,
  options,
  get: () => current,
  restore: (card) => {
    current = card;
    const z = $('home-zone').value;
    $('local-time').value = wall(card.start, z);
    folds();
    if (!$('fold-wrap').hidden) $('fold').value = String(card.start);
    $('length').value = String(card.minutes);
    $('gap').value = String(card.gap);
    $('channel').value = card.channel;
    $('plan-error').textContent = '';
    draw();
  },
});
function draw(updateTools = true) {
  if (updateTools) sync();
  const sheet = $('sheet');
  sheet.replaceChildren();
  $('plan-badge').textContent = current ? 'Prepared' : 'Not prepared';
  if (!current) {
    const length = Number($('length').value),
      gap = Number($('gap').value);
    const strip = el('ol', {
      class: 'timeline',
      'aria-label': 'Relative timing before preparing the plan',
    });
    for (const [key, n] of [
      ['A / First call', length],
      ['Wait', gap],
      ['B / Retry', length],
    ])
      strip.append(el('li', {}, el('span', {}, key), el('strong', {}, n + ' min')));
    sheet.append(
      strip,
      el(
        'p',
        { class: 'timing-note' },
        `The backup starts ${length + gap} minutes after the first call begins.`,
      ),
      el(
        'p',
        {},
        'Prepare the plan to see dates, local start times and UTC offsets on both clocks.',
      ),
    );
    return;
  }
  for (const w of clocks(current, $('home-zone').value, $('away-zone').value)) {
    const pair = el('div', { class: 'time-pair' });
    w.clocks.forEach((c, i) =>
      pair.append(
        el(
          'div',
          {},
          el('span', { class: 'clock-label' }, i === 0 ? 'Your clock' : 'Their clock'),
          el('strong', { class: 'clock-time' }, c.from),
          el('small', { class: 'end' }, 'Until ' + c.to),
        ),
      ),
    );
    sheet.append(
      el(
        'section',
        { class: 'slot' },
        el('h3', {}, w.slot === 'first' ? 'A / First window' : 'B / Backup window'),
        pair,
      ),
    );
  }
  sheet.append(el('p', { class: 'call-route' }, channels.get(current.channel)));
}
function invalidate() {
  current = null;
  draw();
  $('plan-error').textContent = '';
}
function folds() {
  let all = [];
  try {
    all = occurrences($('local-time').value, $('home-zone').value);
  } catch {}
  $('fold-wrap').hidden = all.length < 2;
  options($('fold'), [['', 'Select an offset'], ...all.map((o) => [o.start, o.label])], '');
}
for (const id of ['local-time', 'home-zone', 'fold', 'length', 'gap', 'channel'])
  $(id).addEventListener('input', () => {
    invalidate();
    if (['local-time', 'home-zone'].includes(id)) folds();
  });
// The other clock is a display preference, not part of the shared appointment.
$('away-zone').addEventListener('input', () => draw(false));
$('prepare').addEventListener('click', () => {
  try {
    const input = {
      local: $('local-time').value,
      home: $('home-zone').value,
      occurrence: $('fold').value ? Number($('fold').value) : null,
      minutes: Number($('length').value),
      gap: Number($('gap').value),
      channel: $('channel').value,
    };
    current = schedule(input, idFor());
    $('plan-error').textContent = '';
    $('desk-status').textContent = 'Two windows prepared. Nothing sent.';
    draw();
  } catch (e) {
    invalidate();
    $('plan-error').textContent = e.message;
  }
});
folds();
draw();

let refreshCoach = () => {};
const drill = drillDesk({ $, options, changed: () => refreshCoach() });
refreshCoach = coachDesk({ $, options, drill });
