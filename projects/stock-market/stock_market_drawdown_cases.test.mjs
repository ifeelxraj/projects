import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkDrawdown,
  drawdownCases,
  drawdownStudy,
} from './stock_market_drawdown_cases.mjs';
test('all basket references reproduce using an exhaustive, independent BigInt pair search', () => {
  const rows = [...drawdownCases()];
  assert.equal(rows.length, drawdownStudy.count);
  assert.equal(new Set(rows.map((c) => JSON.stringify(c.inputs))).size, 840);
  assert.equal(new Set(rows.map((c) => c.id)).size, 840);
  for (const c of rows) checkDrawdown(c);
  for (const test of [
    (s) => s.recovered === null,
    (s) => s.recovered > s.trough,
    (s) => s.end > 10000000,
    (s) => s.end < 10000000,
  ])
    assert.ok(rows.some((c) => test(c.expected)));
  const wrong = structuredClone(rows[39]);
  wrong.expected.trough += 1;
  assert.throws(() => checkDrawdown(wrong));
});
