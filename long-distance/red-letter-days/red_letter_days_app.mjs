import { calendar } from '../shared/between_us_calendar.mjs';
import { localToday, prettyDay, monthStart } from '../shared/between_us_dates.mjs';
import { notebook } from '../shared/between_us_notebook.mjs';
import { uniqueId } from '../shared/between_us_records.mjs';
import {
  actionButton as button,
  $,
  attempt,
  command,
  options,
  report,
  submit,
} from '../shared/between_us_forms.mjs';
import { el } from '../shared/between_us_dom.mjs';
import { milestones, keep, kinds, story, forget } from './red_letter_days_model.mjs';
import { monthEvents, upcoming, countdown } from './red_letter_days_occurrences.mjs';
import { since } from './red_letter_days_distance.mjs';
import { calendarFile } from './red_letter_days_ics.mjs';
import { download } from '../shared/between_us_files.mjs';
import { packMilestone, openMilestone } from './red_letter_days_card.mjs';
import {
  fragmentLink,
  fragmentValue,
  copyText,
  revealCopy,
} from '../shared/between_us_share.mjs';
import { backupPanel } from '../shared/between_us_backup_panel.mjs';

const book = notebook('red-letter-days', milestones, () => []);
let selected = localToday(),
  month = monthStart(selected),
  rows = [],
  editing = null,
  original = null;

options(
  $('kind'),
  kinds.map((v) => [v, v]),
);
function fill(e) {
  editing = e?.id ?? null;
  original = e ? JSON.stringify(e) : null;
  $('form-title').textContent = e ? 'Edit milestone' : 'New milestone';
  $('title').value = e?.title || '';
  $('date').value = e?.date || selected;
  $('kind').value = e?.kind || kinds[0];
  $('note').value = e?.note || '';
  $('repeat').value = e?.repeat || 'once';
  $('leap').value = e?.leap || 'feb28';
  showLeap();
}
function redraw() {
  $('jump').value = selected;
  rows = book.read();
  const map = monthEvents(rows, month);
  calendar($('calendar'), {
    month,
    selected,
    describe: (d) => (map.get(d) || []).map((e) => e.title).join(', '),
    onMonth: (m) => {
      month = m;
      redraw();
    },
    onSelect: (d) => {
      selected = d;
      fill();
      redraw();
    },
  });
  showUpcoming();
  showStory();
  $('selected-day').replaceChildren(
    el('h3', {}, prettyDay(selected)),
    ...(monthEvents(rows, selected).get(selected) || []).map((e) =>
      button('Edit ' + e.title, () => fill(e)),
    ),
  );
}
submit('milestone-form', () => {
  const e = {
    id: editing || uniqueId(),
    title: $('title').value,
    date: $('date').value,
    kind: $('kind').value,
    repeat: $('repeat').value,
    leap: $('leap').value,
    note: $('note').value,
  };
  book.update((r) => {
    if (editing && JSON.stringify(r.find((v) => v.id === editing) ?? null) !== original)
      throw new Error('This milestone changed in another tab. Reopen it before editing.');
    return keep(r, e);
  });
  selected = e.date;
  month = monthStart(selected);
  fill();
  redraw();
  report('Saved to your calendar on this device.');
});
command('clear', () => fill());
queueMicrotask(() =>
  attempt(() => {
    fill();
    redraw();
  }),
);

function showLeap() {
  $('leap-field').hidden =
    $('repeat').value !== 'yearly' || !$('date').value.endsWith('02-29');
}
$('date').onchange = showLeap;
$('repeat').onchange = showLeap;
function showUpcoming() {
  const next = upcoming(rows, localToday());
  $('upcoming').replaceChildren(
    ...(next.length
      ? next.slice(0, 8).map(({ event: e, date, days, years }) =>
          el(
            'div',
            { class: 'list-row' },
            el('strong', {}, countdown(days) + ' · ' + e.title),
            el(
              'p',
              { class: 'small' },
              prettyDay(date) +
                (years ? ` · ${years} ${years === 1 ? 'year' : 'years'} together` : ''),
            ),
            button('Show on calendar', () => {
              selected = date;
              month = monthStart(date);
              redraw();
              $('calendar').scrollIntoView({ block: 'center' });
            }),
          ),
        )
      : [
          el(
            'p',
            { class: 'empty' },
            'Add a future reunion or yearly anniversary to start a countdown.',
          ),
        ]),
  );
}
function storyActions(e) {
  return el(
    'div',
    { class: 'row' },
    button('Edit', () => {
      fill(e);
      $('title').focus();
    }),
    button('Share date', () => shareDate(e)),
    el(
      'a',
      {
        class: 'subtle',
        href: fragmentLink(new URL('../pocket-album/', location.href), 'day', e.date),
      },
      'Album for this date',
    ),
    button('Delete', () => {
      if (!confirm('Delete “' + e.title + '” from this device?')) return;
      book.update((r) => forget(r, e.id));
      if (editing === e.id) fill();
      redraw();
      report('Milestone removed.');
    }),
  );
}
function showStory() {
  const list = story(rows, { query: $('find').value, kind: $('filter-kind').value });
  $('story').replaceChildren(
    ...(list.length
      ? list.map((e) =>
          el(
            'article',
            { class: 'list-row' },
            el('span', { class: 'eyebrow' }, e.kind),
            el('h3', {}, e.title),
            el(
              'p',
              { class: 'small' },
              prettyDay(e.date) + ' · ' + since(e.date, localToday()),
            ),
            el('p', {}, e.note),
            storyActions(e),
          ),
        )
      : [el('p', { class: 'empty' }, 'No milestones match yet.')]),
  );
}
options($('filter-kind'), [['', 'All types'], ...kinds.map((v) => [v, v])]);
$('find').oninput = showStory;
$('filter-kind').onchange = showStory;
command('export-ics', () => {
  const next = upcoming(book.read(), localToday());
  if (!next.length) throw new Error('Add a future or annual milestone first.');
  download('our-next-dates.ics', calendarFile(next), 'text/calendar;charset=utf-8');
  report('Calendar file prepared. Import it into your calendar.');
});
async function shareDate(e) {
  const link = fragmentLink(location.href, 'milestone', packMilestone(e));
  if (!(await copyText(link))) {
    $('copy-wrap').hidden = false;
    revealCopy($('copy-link'), link);
  }
  report(
    'Date postcard prepared. Anyone with the link can read the title, date and repeat rule. Notes are excluded.',
  );
}
function incoming() {
  const token = fragmentValue(location.hash, 'milestone');
  if (!token) return;
  const e = openMilestone(token, uniqueId());
  const dismiss = () => {
    history.replaceState(null, '', location.pathname);
    $('incoming').replaceChildren();
  };
  $('incoming').replaceChildren(
    el(
      'section',
      { class: 'panel' },
      el('div', { class: 'eyebrow' }, 'A date postcard for you'),
      el('h2', {}, e.title),
      el('p', {}, prettyDay(e.date) + ' · ' + e.repeat),
      button('Add to my calendar', () => {
        book.update((list) => keep(list, e));
        dismiss();
        selected = e.date;
        month = monthStart(e.date);
        fill();
        redraw();
        report('Invitation saved on this device.');
      }),
      button('Dismiss', dismiss),
    ),
  );
}
queueMicrotask(() => attempt(incoming));
backupPanel($('backup'), {
  space: 'red-letter-days',
  book,
  validate: milestones,
  refresh: () => {
    fill();
    redraw();
  },
});
function navigate(d) {
  if (!d) return;
  month = monthStart(d);
  selected = d;
  fill();
  redraw();
}
command('today', () => navigate(localToday()));
$('jump').onchange = () => attempt(() => navigate($('jump').value));
