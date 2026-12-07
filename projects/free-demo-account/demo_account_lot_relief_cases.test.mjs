import test from 'node:test';
import assert from 'node:assert/strict';
import { deskStudy as s } from './demo_account_lot_relief_cases.mjs';
test('2,496 lot schedules agree with unit-inventory and BigInt remaining-basis reconciliation', () => {
  const rows = [...s.make()];
  assert.equal(rows.length, s.count);
  assert.equal(new Set(rows.map((c) => JSON.stringify(c.inputs))).size, s.count);
  for (const c of rows) s.check(c);
  for (const sign of [-1, 0, 1])
    assert.ok(
      rows.some((c) => Math.sign(c.expected.fifoReal - c.expected.lifoReal) === sign),
    );
  assert.ok(rows.some((c) => c.expected.fifoReal * c.expected.lifoReal < 0));
  const c = structuredClone(rows[7]);
  c.expected.poolBasis++;
  assert.throws(() => s.check(c));
});
