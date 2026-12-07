import test from 'node:test';
import assert from 'node:assert/strict';
import { deskStudy as s } from './trading_terminal_exit_depth_cases.mjs';
test('all 2,496 exits reconcile with independent capacity integrals, including a mark that breaks even before an executable sale', () => {
  const rows = [...s.make()];
  assert.equal(rows.length, s.count);
  assert.equal(new Set(rows.map((c) => JSON.stringify(c.inputs))).size, s.count);
  for (const c of rows) s.check(c);
  for (const test of [
    (v) => v.missed > 0,
    (v) => v.fullWindows < 30,
    (v) => v.firstFlat === null,
    (v) => v.firstFlat !== null,
    (v) => v.firstMark !== null && (v.firstFlat === null || v.firstMark < v.firstFlat),
  ])
    assert.ok(rows.some((c) => test(c.expected)));
  const w = structuredClone(rows[0]);
  w.expected.entry++;
  assert.throws(() => s.check(w));
});
