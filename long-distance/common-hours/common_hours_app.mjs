import {
  DAYS,
  lengths,
  clock,
  quarter,
  hours,
  windows,
  face,
  pack,
  unpack,
} from './common_hours_windows.mjs';
import { localZone, wall } from '../date-night/date_night_zones.mjs';
import { $, report, options, submit } from '../shared/between_us_forms.mjs';
import { el } from '../shared/between_us_dom.mjs';
import { copyCard, fieldCode, fieldLink } from '../shared/between_us_fieldnotes.mjs';
const local = localZone();
const defaultAway = local === 'UTC' ? 'Asia/Kolkata' : 'UTC';
const sampleZones = [
  'UTC',
  local,
  'Asia/Kolkata',
  'Asia/Kathmandu',
  'Europe/London',
  'America/New_York',
  'Australia/Sydney',
  'Pacific/Auckland',
];
$('zones').replaceChildren(
  ...[...new Set([...sampleZones, ...(Intl.supportedValuesOf?.('timeZone') || [])])].map(
    (z) => el('option', { value: z }),
  ),
);
function panel(id, title, defaults) {
  const z = el('input', {
      id: id + '-zone',
      list: 'zones',
      required: true,
      'aria-label': `${title}: time zone`,
    }),
    from = el('input', {
      id: id + '-from',
      type: 'time',
      step: 900,
      required: true,
      'aria-label': `${title}: window starts`,
    }),
    to = el('input', {
      id: id + '-to',
      type: 'time',
      step: 900,
      required: true,
      'aria-label': `${title}: window ends`,
    });
  const checks = DAYS.map((n, i) =>
    el('input', { type: 'checkbox', 'aria-label': `${title}: ${n}`, value: i }),
  );
  const inputs = el(
    'fieldset',
    { class: 'hours-person' },
    el('legend', {}, title),
    el('label', {}, 'IANA time zone', z),
    el(
      'fieldset',
      { class: 'hours-days' },
      el('legend', {}, 'Starting weekdays'),
      el(
        'div',
        { class: 'hours-checks' },
        ...checks.map((c, i) => el('label', {}, c, DAYS[i])),
      ),
    ),
    el(
      'div',
      { class: 'row' },
      el('label', {}, 'From', from),
      el('label', {}, 'Until', to),
    ),
  );
  $('people').append(inputs);
  function set(h) {
    z.value = h.zone;
    from.value = clock(h.from);
    to.value = clock(h.to);
    checks.forEach((c, i) => (c.checked = Boolean(h.days & (1 << i))));
  }
  set(defaults);
  return {
    set,
    read: () =>
      hours(
        z.value.trim(),
        checks.reduce((n, c, i) => (c.checked ? n | (1 << i) : n), 0),
        quarter(from.value),
        quarter(to.value),
      ),
  };
}
const mine = panel('mine', 'Your hours', hours(local, 127, 72, 88)),
  theirs = panel('theirs', 'Their hours', hours(defaultAway, 127, 48, 76));
$('first').value = wall(Date.now(), local).slice(0, 10);
options(
  $('minutes'),
  lengths.map((n) => [n, `${n} minutes`]),
);
$('minutes').value = 30;
const clear = copyCard(
  $('copy'),
  $('fallback'),
  () => fieldLink(location.href, 'common-hours', 'hours', pack(mine.read())),
  report,
);
function invalidate() {
  clear();
  $('results').replaceChildren();
  $('summary').textContent = 'Set or update both panels, then find your windows.';
}
$('week').addEventListener('input', invalidate);
$('week').addEventListener('change', invalidate);
function receive() {
  invalidate();
  try {
    const code = fieldCode(location.hash, 'hours');
    if (code) {
      theirs.set(unpack(code));
      report(
        'Their weekly hours filled in. Nothing was saved. Set your own panel to compare.',
      );
    } else theirs.set(hours(defaultAway, 127, 48, 76));
  } catch (e) {
    theirs.set(hours(defaultAway, 127, 48, 76));
    report(e.message, true);
  }
}
window.addEventListener('hashchange', receive);
receive();
submit('week', () => {
  invalidate();
  const a = mine.read(),
    b = theirs.read(),
    minutes = Number($('minutes').value),
    ranges = windows($('first').value, minutes, a, b, Date.now());
  $('summary').textContent = ranges.length
    ? `${ranges.length} shared window${ranges.length === 1 ? '' : 's'}. Each fits the full ${minutes} minutes.`
    : 'No full call fits this week. Try different starting weekdays, a wider window or a shorter call.';
  for (const [i, r] of ranges.entries()) {
    $('results').append(
      el(
        'article',
        { class: 'hours-window' },
        el('h3', {}, `Window ${i + 1} · ${(r.end - r.start) / 60000} minutes together`),
        el('p', {}, 'You: ' + face(r.start, a.zone) + ' → ' + face(r.end, a.zone)),
        el('p', {}, 'Them: ' + face(r.start, b.zone) + ' → ' + face(r.end, b.zone)),
      ),
    );
  }
});
