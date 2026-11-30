import { calendar } from '../shared/between_us_calendar.mjs';
import { localToday, prettyDay, monthStart } from '../shared/between_us_dates.mjs';
import { notebook } from '../shared/between_us_notebook.mjs';
import {
  $,
  attempt,
  command,
  options,
  report,
  submit,
} from '../shared/between_us_forms.mjs';
import { el } from '../shared/between_us_dom.mjs';
import {
  diary,
  entry,
  flows,
  moods,
  comforts,
  browse,
  checkedSave,
  removeDay,
} from './petal_diary_model.mjs';
import { monthSummary, estimate, intervals } from './petal_diary_patterns.mjs';
import { backupPanel } from '../shared/between_us_backup_panel.mjs';
import { supportRequest } from './petal_diary_support.mjs';
import { copyText, revealCopy } from '../shared/between_us_share.mjs';

const book = notebook('petal-diary', diary, () => []);
let selected = localToday(),
  month = monthStart(selected),
  rows = [];
function redraw() {
  rows = book.read();
  calendar($('calendar'), {
    month,
    selected,
    describe: (d) => {
      const e = rows.find((e) => e.date === d);
      return !e
        ? ''
        : e.start
          ? 'Period start'
          : e.flow !== 'not logged'
            ? e.flow + ' flow'
            : 'Journal check-in';
    },
    onMonth: (m) => {
      month = m;
      attempt(redraw);
    },
    onSelect: choose,
  });
  showRhythm();
  showHistory();
  const s = monthSummary(rows, month);
  $('month-count').textContent =
    `This month: ${s.days} logged days · ${s.flowDays} flow days · ${s.notes} notes · ${s.starts} period starts.`;
}
let oldDay = null,
  baseline = null;
function choose(date) {
  if (
    baseline !== null &&
    JSON.stringify(formDay()) !== baseline &&
    !confirm('Leave this day without saving your draft?')
  )
    return false;
  pick(date);
  return true;
}
function pick(date) {
  selected = date;
  month = monthStart(date);
  redraw();
  const e =
    rows.find((e) => e.date === date) || entry({ date, flow: 'not logged', note: '' });
  oldDay = JSON.stringify(rows.find((e) => e.date === date) ?? null);
  $('day-title').textContent = prettyDay(date);
  $('jump').value = date;
  $('delete-day').disabled = !rows.some((e) => e.date === date);
  $('flow').value = e.flow;
  $('start').checked = e.start;
  $('note').value = e.note;
  $('mood').value = e.mood;
  for (const box of $('care-tags').querySelectorAll('input'))
    box.checked = e.care.includes(box.value);
  baseline = JSON.stringify(formDay());
}
function formDay() {
  return {
    date: selected,
    start: $('start').checked,
    flow: $('flow').value,
    note: $('note').value,
    mood: $('mood').value,
    care: [...$('care-tags').querySelectorAll('input:checked')].map((b) => b.value),
  };
}
options(
  $('flow'),
  flows.map((v) => [v, v]),
);
submit('day-form', () => {
  book.update((list) => {
    if (JSON.stringify(list.find((e) => e.date === selected) ?? null) !== oldDay)
      throw new Error(
        'This day changed in another tab. Copy your draft, then reopen the date before saving.',
      );
    return checkedSave(list, formDay());
  });
  pick(selected);
  report('Saved on this device only.');
});
queueMicrotask(() => attempt(() => pick(selected)));

options(
  $('mood'),
  moods.map((v) => [v, v]),
);
for (const tag of comforts)
  $('care-tags').append(
    el('label', { class: 'check' }, el('input', { type: 'checkbox', value: tag }), tag),
  );
command('today', () => choose(localToday()));
$('jump').onchange = () => {
  if ($('jump').value)
    attempt(() => {
      if (!choose($('jump').value)) $('jump').value = selected;
    });
};
function showRhythm() {
  showEstimate();
  const list = intervals(rows).slice(-6).reverse();
  $('rhythm').replaceChildren(
    ...(list.length
      ? list.map((i) =>
          el(
            'p',
            { class: 'list-row small' },
            `${prettyDay(i.from)} → ${prettyDay(i.to)} · ${i.days} days`,
          ),
        )
      : [
          el(
            'p',
            { class: 'empty' },
            'Mark two period starts to see your first observed interval.',
          ),
        ]),
  );
}
function showEstimate() {
  const box = $('estimate');
  box.hidden = !$('estimate-toggle').checked;
  if (box.hidden) return;
  const v = estimate(rows, localToday());
  box.textContent = !v
    ? 'Three recorded starts are needed for this estimate.'
    : v.past
      ? 'The estimated date has passed. No new period is assumed.'
      : `Rough estimate: ${prettyDay(v.date)}, based on a recent median of ${v.interval} days. Timing can vary.`;
}
$('estimate-toggle').onchange = showEstimate;
let page = 0;
function matches() {
  return browse(rows, {
    query: $('query').value,
    flow: $('filter-flow').value,
    mood: $('filter-mood').value,
  });
}
function showHistory() {
  const list = matches(),
    size = 8;
  page = Math.min(page, Math.max(0, Math.ceil(list.length / size) - 1));
  $('history').replaceChildren(
    ...list.slice(page * size, page * size + size).map((e) =>
      el(
        'div',
        { class: 'list-row' },
        el(
          'button',
          {
            class: 'subtle',
            type: 'button',
            onclick: () => {
              if (choose(e.date)) $('note').focus();
            },
          },
          prettyDay(e.date),
        ),
        el('p', {}, e.note || 'No written note'),
        el(
          'small',
          {},
          [e.flow, e.mood, ...e.care].filter((s) => s !== 'not logged').join(' · '),
        ),
      ),
    ),
  );
  if (!list.length)
    $('history').append(el('p', { class: 'empty' }, 'No matching check-ins.'));
  if (list.length > size)
    $('history').append(
      el(
        'div',
        { class: 'row' },
        el(
          'button',
          {
            class: 'subtle',
            disabled: page === 0,
            onclick: () => {
              page--;
              showHistory();
            },
          },
          'Newer',
        ),
        el('span', {}, `${page + 1} / ${Math.ceil(list.length / size)}`),
        el(
          'button',
          {
            class: 'subtle',
            disabled: (page + 1) * size >= list.length,
            onclick: () => {
              page++;
              showHistory();
            },
          },
          'Older',
        ),
      ),
    );
}
$('query').oninput = () => {
  page = 0;
  showHistory();
};
for (const [id, list] of [
  ['filter-flow', flows],
  ['filter-mood', moods],
]) {
  options($(id), [['', 'All'], ...list.map((v) => [v, v])]);
  $(id).onchange = () => {
    page = 0;
    showHistory();
  };
}
command('delete-day', () => {
  if (!confirm(`Delete your check-in for ${prettyDay(selected)} from this device?`)) return;
  book.update((list) => removeDay(list, selected));
  pick(selected);
  report('That day was deleted.');
});
backupPanel($('backup'), {
  space: 'petal-diary',
  book,
  validate: diary,
  refresh: () => pick(selected),
  max: 12_000_000,
});
options(
  $('request-tag'),
  comforts.map((v) => [v, v]),
);
command('request-copy', async () => {
  const text = supportRequest($('request-tag').value);
  if (!(await copyText(text))) revealCopy($('request-text'), text);
  report('Only the support request is prepared for sharing.');
});
