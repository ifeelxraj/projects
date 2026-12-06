import test from 'node:test';
import assert from 'node:assert/strict';
import { deskStudy as s } from './demo_account_unit_return_cases.mjs';
test('1,320 account flows reconcile to a separate three-price BigInt cash ledger and linked sub-period gains', () => {
  const rows = [...s.make()];
  assert.equal(rows.length, s.count);
  assert.equal(new Set(rows.map((r) => JSON.stringify(r.inputs))).size, s.count);
  for (const c of rows) s.check(c);
  assert.ok(rows.some((r) => r.expected.naive > 0 && r.expected.twr < 0));
  assert.ok(rows.some((r) => r.expected.naive < 0 && r.expected.twr > 0));
  assert.ok(rows.some((r) => r.expected.twr !== r.expected.dietz));
  const bad = structuredClone(rows[60]);
  bad.expected.twr++;
  assert.throws(() => s.check(bad));
});
