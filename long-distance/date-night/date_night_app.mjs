import { el } from '../shared/between_us_dom.mjs';
import {
  actionButton as btn,
  $,
  options,
  attempt,
  report,
  command,
  submit,
} from '../shared/between_us_forms.mjs';
import { notebook } from '../shared/between_us_notebook.mjs';
import { uniqueId } from '../shared/between_us_records.mjs';
import { optionsFor, draw } from './date_night_deck.mjs';
import { localZone, wall, moment, paired, instants } from './date_night_zones.mjs';
import { plans, keep, agenda, conflicts } from './date_night_plans.mjs';
import { appointment } from './date_night_calendar.mjs';
import { download } from '../shared/between_us_files.mjs';
import { pack, unpack } from './date_night_invite.mjs';
import {
  fragmentLink,
  fragmentValue,
  copyText,
  revealCopy,
} from '../shared/between_us_share.mjs';
import { suggestions } from './date_night_overlap.mjs';
import { backupPanel } from '../shared/between_us_backup_panel.mjs';

const book = notebook('date-night', plans, () => []);
let rows = [],
  seen = [],
  idea = null,
  editing = null;
function pick() {
  const v = draw(
    optionsFor({ energy: $('energy').value, budget: +$('budget').value }),
    seen,
  );
  if (!v) {
    idea = null;
    $('idea').replaceChildren(
      el(
        'p',
        { class: 'empty' },
        'No matching recipe. Try another energy or a longer date.',
      ),
    );
    return;
  }
  idea = v.item;
  seen = v.seen;
  $('idea').replaceChildren(
    el('h3', {}, idea.name),
    el('p', { class: 'small' }, `${idea.minutes} minutes · ${idea.kit}`),
    el('ol', {}, ...idea.steps.map((s) => el('li', {}, s))),
    btn('Plan this idea', () => {
      $('title').value = idea.name;
      $('minutes').value = idea.minutes;
      $('title').focus();
    }),
  );
}
command('draw', pick);
for (const id of ['energy', 'budget'])
  $(id).onchange = () => {
    seen = [];
    pick();
  };
function zones() {
  return { home: $('home-zone').value.trim(), away: $('away-zone').value.trim() };
}
function reset() {
  editing = null;
  $('plan-heading').textContent = 'Our next date';
  $('title').value = '';
  $('note').value = '';
  $('minutes').value = 30;
  $('when').value = wall(
    Math.ceil((Date.now() + 3600000) / 1800000) * 1800000,
    zones().home,
  );
  preview();
}
function value() {
  const z = zones();
  return {
    id: editing || uniqueId(),
    title: $('title').value,
    start: moment($('when').value, z.home, $('fold').value),
    minutes: +$('minutes').value,
    note: $('note').value,
    ...z,
  };
}
function actions(p) {
  return el(
    'div',
    {},
    el('p', { class: 'small' }, `${p.minutes} minutes · ${p.home}`),
    el(
      'p',
      { class: 'small' },
      `Their clock: ${wall(p.start, p.away).replace('T', ' ')} · ${p.away}`,
    ),
    el('p', {}, p.note),
    el(
      'div',
      { class: 'row' },
      btn('Invite my person', () => share(p)),
      btn('Calendar file', () =>
        download('our-date-night.ics', appointment(p), 'text/calendar;charset=utf-8'),
      ),
      btn('Remove', () => {
        if (!confirm('Remove “' + p.title + '” from this browser?')) return;
        book.update((list) => list.filter((v) => v.id !== p.id));
        if (editing === p.id) reset();
        redraw();
        report('Plan removed.');
      }),
      btn('Edit', () => revise(p)),
      btn(p.state === 'done' ? 'Mark planned' : 'Mark complete', () => {
        book.update((list) =>
          keep(list, { ...p, state: p.state === 'done' ? 'planned' : 'done' }),
        );
        redraw();
        report('Date status updated.');
      }),
    ),
  );
}
function redraw() {
  rows = book.read();
  const list = agenda(rows, $('tray').value, Date.now());
  $('agenda').replaceChildren(
    ...(list.length
      ? list.map((p) =>
          el(
            'article',
            { class: 'list-row' },
            el('h3', {}, p.title),
            el('p', {}, wall(p.start, p.home).replace('T', ' ')),
            actions(p),
          ),
        )
      : [
          el(
            'p',
            { class: 'empty' },
            'No dates in this tray. Choose an idea and save a plan.',
          ),
        ]),
  );
}
submit('plan-form', () => {
  const p = value();
  const overlap = conflicts(book.read(), p);
  if (
    overlap.length &&
    !confirm(`This overlaps ${overlap.map((x) => x.title).join(', ')}. Save anyway?`)
  )
    return;
  book.update((list) => keep(list, { ...list.find((v) => v.id === editing), ...p }));
  reset();
  redraw();
  report('Date saved on this device.');
});
command('new-plan', reset);
queueMicrotask(() =>
  attempt(() => {
    reset();
    pick();
    redraw();
  }),
);

$('home-zone').value = localZone();
$('away-zone').value = 'UTC';
const names = Intl.supportedValuesOf?.('timeZone') || [
  'Asia/Kolkata',
  'Europe/London',
  'America/New_York',
];
$('zones').replaceChildren(...['UTC', ...names].map((value) => el('option', { value })));
function preview() {
  $('fold-wrap').hidden = true;
  try {
    const { home, away } = zones(),
      candidates = instants($('when').value, home);
    $('fold-wrap').hidden = candidates.length < 2;
    const start = moment($('when').value, home, $('fold').value),
      both = paired(start, home, away);
    $('preview').textContent =
      `You: ${both.home.replace('T', ' ')} · Them: ${both.away.replace('T', ' ')}${both.dayDifference ? ' (different calendar day)' : ''}`;
  } catch (e) {
    $('preview').textContent = e.message;
  }
}
for (const id of ['when', 'home-zone', 'away-zone'])
  $(id).addEventListener('input', preview);
$('fold').onchange = preview;
$('tray').onchange = () => attempt(redraw);
function revise(p) {
  editing = p.id;
  $('plan-heading').textContent = 'Edit our date';
  $('home-zone').value = p.home;
  $('away-zone').value = p.away;
  $('when').value = wall(p.start, p.home);
  $('fold').value =
    instants($('when').value, p.home).indexOf(p.start) > 0 ? 'later' : 'earlier';
  $('title').value = p.title;
  $('minutes').value = p.minutes;
  $('note').value = p.note;
  preview();
  $('title').focus();
}
async function share(p) {
  const link = fragmentLink(location.href, 'date', pack(p));
  if (!(await copyText(link))) {
    $('link-wrap').hidden = false;
    revealCopy($('link'), link);
  }
  report(
    'Invitation prepared: title, time, duration and zones only. The private note stays here.',
  );
}
function incoming() {
  const token = fragmentValue(location.hash, 'date');
  if (!token) return;
  const p = unpack(token, uniqueId());
  const clear = () => {
    history.replaceState(null, '', location.pathname);
    $('arrival').replaceChildren();
  };
  $('arrival').replaceChildren(
    el(
      'section',
      { class: 'panel' },
      el('div', { class: 'eyebrow' }, 'You have a date invitation'),
      el('h2', {}, p.title),
      el(
        'p',
        {},
        `${wall(p.start, p.home).replace('T', ' ')} · ${p.home} · ${p.minutes} minutes`,
      ),
      btn('Keep this plan', () => {
        book.update((list) => keep(list, p));
        clear();
        redraw();
        report('Date invitation kept. Your copy is independent.');
      }),
      btn('Dismiss', clear),
    ),
  );
}
queueMicrotask(() => attempt(incoming));
for (const [id, label, n] of [
  ['a-from', 'Your window starts', 9],
  ['a-to', 'Your window ends', 22],
  ['b-from', 'Their window starts', 9],
  ['b-to', 'Their window ends', 22],
]) {
  const select = el('select', { id });
  options(
    select,
    Array.from({ length: 24 }, (_, n) => [String(n), String(n).padStart(2, '0') + ':00']),
  );
  select.value = String(n);
  $('windows').append(el('label', {}, label, select));
}
command('suggest', () => {
  const { home, away } = zones(),
    list = suggestions(
      Date.now(),
      home,
      away,
      [+$('a-from').value, +$('a-to').value],
      [+$('b-from').value, +$('b-to').value],
    );
  $('suggestions').replaceChildren(
    ...(list.length
      ? list.map((t) =>
          btn(
            `${wall(t, home).replace('T', ' ')} / ${wall(t, away).replace('T', ' ')}`,
            () => {
              $('when').value = wall(t, home);
              $('fold').value =
                instants($('when').value, home).indexOf(t) > 0 ? 'later' : 'earlier';
              preview();
              $('title').focus();
            },
          ),
        )
      : [el('p', { class: 'empty' }, 'No common start found. Widen one window.')]),
  );
});
backupPanel($('backup'), {
  space: 'date-night',
  book,
  validate: plans,
  refresh: () => {
    reset();
    redraw();
  },
});
