import test from 'node:test';
import assert from 'node:assert/strict';
import { deskStudy as s } from './finance_cash_calendar_cases.mjs';
test('all weekday/payroll/bill references reproduce at each daily close from independent cumulative cash', () => {
  const rows = [...s.make()];
  assert.equal(rows.length, s.count);
  assert.equal(new Set(rows.map((r) => JSON.stringify(r.inputs))).size, 1260);
  for (const r of rows) s.check(r);
  assert.ok(rows.some((r) => r.expected.topUp > 0));
  assert.ok(rows.some((r) => r.expected.firstShort === null));
  const b = structuredClone(rows.at(-1));
  b.expected.worstDay++;
  assert.throws(() => s.check(b));
});
