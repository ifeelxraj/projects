import test from 'node:test';
import assert from 'node:assert/strict';
import { deskStudy as s } from './trading_terminal_bracket_cases.mjs';
test('replaying both possible extreme orders bounds all 1,200 windows without inventing which happened first', () => {
  const rows = [...s.make()];
  assert.equal(rows.length, s.count);
  assert.equal(new Set(rows.map((c) => JSON.stringify(c.inputs))).size, s.count);
  for (const c of rows) s.check(c);
  for (const f of [
    (e) => e.low < e.high,
    (e) => e.low === e.high && e.low === e.stop,
    (e) => e.low === e.high && e.high === e.target,
  ])
    assert.ok(rows.some((c) => f(c.expected)));
  const bad = structuredClone(rows.find((c) => c.expected.low < c.expected.high));
  bad.expected.high = bad.expected.low;
  assert.throws(() => s.check(bad));
});
