import test from 'node:test';
import assert from 'node:assert/strict';
import { deskStudy as s } from './finance_sinking_fund_cases.mjs';
test('2,496 goal studies meet independent reverse minimality and forward cash conservation checks', () => {
  const rows = [...s.make()];
  assert.equal(rows.length, s.count);
  assert.equal(new Set(rows.map((c) => JSON.stringify(c.inputs))).size, s.count);
  for (const c of rows) s.check(c);
  assert.ok(rows.some((c) => c.expected.required === 0));
  assert.ok(rows.some((c) => c.expected.end > c.expected.target));
  const wrong = structuredClone(rows[3]);
  wrong.expected.required++;
  assert.throws(() => s.check(wrong));
});
