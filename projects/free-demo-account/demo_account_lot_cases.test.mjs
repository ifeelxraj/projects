import test from 'node:test';
import assert from 'node:assert/strict';
import { lotCases, checkLot } from './demo_account_lot_cases.mjs';
test('independent rational cost allocation reconciles every trial including holds and full exits', () => {
  const keys = new Set(),
    signs = new Set();
  for (const c of lotCases()) {
    checkLot(c);
    keys.add(JSON.stringify(c.lot));
    signs.add(Math.sign(c.expected.realised));
  }
  assert.equal(keys.size, 6240);
  assert.equal(signs.size, 3);
});
