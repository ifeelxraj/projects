import test from 'node:test';
import assert from 'node:assert/strict';
import { event, keep, milestones } from '../red-letter-days/red_letter_days_model.mjs';
import { inYear, nextDate } from '../red-letter-days/red_letter_days_occurrences.mjs';
import { upcoming, countdown } from '../red-letter-days/red_letter_days_occurrences.mjs';
import { monthEvents } from '../red-letter-days/red_letter_days_occurrences.mjs';
import { story, forget } from '../red-letter-days/red_letter_days_model.mjs';
import { calendarFile } from '../red-letter-days/red_letter_days_ics.mjs';
import { fold } from '../shared/between_us_ical.mjs';
import { packMilestone, openMilestone } from '../red-letter-days/red_letter_days_card.mjs';
import { since } from '../red-letter-days/red_letter_days_distance.mjs';

const first = { id: 'first', title: ' First hello ', date: '2024-02-29' };
test('milestones have a bounded name, real date and unique identity', () => {
  const a = keep([], first);
  assert.equal(a[0].title, 'First hello');
  assert.equal(keep(a, { ...first, title: 'Hello again' }).length, 1);
  assert.throws(() => milestones([first, first]));
  assert.throws(() => event({ ...first, title: ' ' }));
  assert.throws(() => event({ ...first, date: '2025-02-29' }));
});

test('reunions may be one time while anniversaries recur with an explicit leap policy', () => {
  assert.equal(event(first).repeat, 'once');
  assert.equal(event({ ...first, repeat: 'yearly', leap: 'mar01' }).leap, 'mar01');
  assert.throws(() => event({ ...first, repeat: 'daily' }));
});
test('yearly occurrences never precede the original date and honor century leap rules', () => {
  const a = event({ ...first, repeat: 'yearly' });
  assert.equal(inYear(a, 2023), null);
  assert.equal(inYear(a, 2100), '2100-02-28');
  assert.equal(inYear({ ...a, leap: 'mar01' }, 2025), '2025-03-01');
  assert.equal(nextDate(a, '2025-03-01'), '2026-02-28');
  assert.equal(nextDate(a, '2020-01-01'), a.date);
});
test('upcoming board omits past visits and includes today with completed years', () => {
  const a = event({ ...first, repeat: 'yearly' }),
    b = event({ ...first, id: 'visit', title: 'Meet', date: '2025-03-01' });
  const next = upcoming([event(first), a, b], '2025-02-28');
  assert.deepEqual(
    next.map((i) => [i.event.id, i.days, i.years]),
    [
      ['first', 0, 1],
      ['visit', 1, 0],
    ],
  );
  assert.equal(countdown(1), 'Tomorrow');
});
test('a calendar square can hold more than one milestone including annual occurrences', () => {
  const a = event({ ...first, repeat: 'yearly' }),
    b = event({ ...first, id: 'visit', date: '2025-02-28' });
  assert.deepEqual(
    monthEvents([a, b], '2025-02-01')
      .get(b.date)
      .map((e) => e.id),
    ['first', 'visit'],
  );
  assert.equal(monthEvents([a, b], '2025-03-01').size, 0);
});
test('the story timeline searches dated originals and keeps its input unchanged', () => {
  const a = event(first),
    b = event({
      ...first,
      id: 'b',
      date: '2025-07-01',
      title: 'Visit',
      kind: 'reunion',
      note: 'First summer',
    });
  assert.deepEqual(
    story([a, b], { query: 'first' }).map((e) => e.id),
    ['b', 'first'],
  );
  assert.equal(story([a, b], { kind: 'reunion' }).length, 1);
  assert.deepEqual(forget([a, b], b.id), [a]);
});
test('calendar exports are all-day, escape special text and exclude private notes', () => {
  const e = event({ ...first, title: 'Roses, tea; us', note: 'private words' }),
    out = calendarFile([{ event: e, date: e.date }], new Date(0));
  assert.ok(out.includes('SUMMARY:Roses\\, tea\\; us'));
  assert.match(out, /DTSTART;VALUE=DATE:20240229/);
  assert.ok(!out.includes('private words'));
  assert.ok(out.endsWith('END:VCALENDAR\r\n'));
});
test('iCalendar lines fold at octet boundaries without slicing Unicode hearts', () => {
  const s = 'SUMMARY:' + '💌'.repeat(60),
    v = fold(s);
  assert.equal(v.replaceAll('\r\n ', ''), s);
  assert.ok(v.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
});
test('a date invitation imports as a new local milestone and intentionally drops notes', () => {
  const a = event({ ...first, note: 'do not share', repeat: 'yearly' }),
    b = openMilestone(packMilestone(a), 'recipient');
  assert.equal(b.title, a.title);
  assert.equal(b.repeat, 'yearly');
  assert.equal(b.note, '');
  assert.equal(b.id, 'recipient');
  assert.throws(() => openMilestone('bad', 'x'));
});
test('time-since captions distinguish a future reunion from an existing memory', () => {
  assert.match(since('2026-06-01', '2026-06-02'), /^1 day since/);
  assert.match(since('2026-06-01', '2026-05-30'), /^2 days until/);
  assert.match(since('2026-06-01', '2026-06-01'), /Day one/);
});
