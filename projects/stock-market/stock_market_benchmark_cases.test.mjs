import test from 'node:test';
import assert from 'node:assert/strict';
import { deskStudy as s } from './stock_market_benchmark_cases.mjs';
test('1,200 independent windows include volume-weighted premiums, discounts and equal printed prices', () => {
  const rows = [...s.make()];
  assert.equal(rows.length, s.count);
  assert.equal(new Set(rows.map((r) => JSON.stringify(r.inputs))).size, s.count);
  for (const r of rows) s.check(r);
  for (const sign of [-1, 0, 1])
    assert.ok(rows.some((r) => Math.sign(r.expected.weighted - r.expected.equal) === sign));
  const bad = structuredClone(rows[39]);
  bad.expected.halfAt++;
  assert.throws(() => s.check(bad));
});
