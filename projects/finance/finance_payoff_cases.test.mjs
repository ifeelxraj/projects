import test from 'node:test';
import assert from 'node:assert/strict';
import { payoffCases, checkPayoff } from './finance_payoff_cases.mjs';
test('840 distinct pairs of repayment schedules reconcile to a separate BigInt ledger', () => {
  const keys = new Set(),
    wins = new Set();
  for (const c of payoffCases()) {
    checkPayoff(c);
    keys.add(JSON.stringify(c.inputs));
    wins.add(Math.sign(c.expected.balanceInterest - c.expected.rateInterest));
  }
  assert.equal(keys.size, 840);
  assert.ok(wins.has(1) && wins.has(0));
});
