import test from 'node:test';
import assert from 'node:assert/strict';
import { runCalendar, creditDay } from './finance_cash_calendar.mjs';
const base = { plan: 'apprentice', weekday: 0, delay: 0, due: 9, bill: 4800 };
test('pay posts after a calendar lag then rolls forward over weekends, before that day’s bills', () => {
  assert.equal(creditDay(1, 5, 0), 3);
  assert.equal(creditDay(15, 4, 1), 18);
  const r = runCalendar({ ...base, weekday: 5, delay: 0, due: 2, bill: 100 });
  assert.deepEqual(r.posting, [3, 17]);
  assert.equal(r.rows[1].actual, (3200 - 440 - 7700 - 100) * 100);
  assert.equal(r.scores.firstShort, 2);
  assert.equal(r.rows[2].posted, 1220000);
  assert.equal(r.rows.at(-1).actual, r.rows.at(-1).nominal);
});
test('zero lag on a Monday matches both paths; the reported buffer is exactly sufficient', () => {
  const a = runCalendar(base);
  assert.deepEqual(
    a.rows.map((x) => x.actual),
    a.rows.map((x) => x.nominal),
  );
  const b = runCalendar({ ...base, delay: 5, bill: 40000 });
  assert.ok(b.scores.topUp > 0);
  assert.equal(Math.min(...b.rows.map((r) => r.actual + b.scores.topUp)), 0);
  for (const x of [
    { weekday: 7 },
    { delay: 0.5 },
    { due: 29 },
    { bill: -1 },
    { plan: 'other' },
  ])
    assert.throws(() => runCalendar({ ...base, ...x }));
});
