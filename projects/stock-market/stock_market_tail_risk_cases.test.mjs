import test from 'node:test';
import assert from 'node:assert/strict';
import { deskStudy as s } from './stock_market_tail_risk_cases.mjs';
test('2,496 empirical loss tails agree with independent histogram thresholds and excess-loss arithmetic', () => {
  const rows = [...s.make()];
  assert.equal(rows.length, s.count);
  assert.equal(new Set(rows.map((c) => JSON.stringify(c.inputs))).size, s.count);
  for (const c of rows) s.check(c);
  assert.ok(rows.some((c) => c.expected.tailMean === c.expected.worst));
  assert.ok(rows.some((c) => c.expected.tailMean > c.expected.cutoff));
  const c = structuredClone(rows[19]);
  c.expected.cutStart++;
  assert.throws(() => s.check(c));
});
