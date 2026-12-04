import test from 'node:test';
import assert from 'node:assert/strict';
import { reserveCases, checkReserve } from './finance_reserve_cases.mjs';
test('household contracts cover both horizons, all caps, shock dates and magnitudes without repeated inputs', () => {
  const keys = new Set(),
    states = new Set();
  for (const c of reserveCases()) {
    checkReserve(c);
    keys.add(JSON.stringify([c.plan, c.cap]));
    states.add(c.expected.state);
  }
  assert.equal(keys.size, 6240);
  assert.equal(states.size, 3);
});
