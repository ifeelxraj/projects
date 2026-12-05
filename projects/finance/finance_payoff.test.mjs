import test from 'node:test';
import assert from 'node:assert/strict';
import { payoff } from './finance_payoff.mjs';
const opts = { extra: 0, windfall: 0, month: 1 };
test('interest rounds half up per loan; surplus never pays below zero', () => {
  const r = payoff(
    [
      { balance: 50, apr: 1200, minimum: 100 },
      { balance: 150, apr: 1200, minimum: 220 },
    ],
    opts,
    'rate',
  );
  assert.deepEqual(r.rows[0].charges, [1, 2]);
  assert.deepEqual(r.rows[0].payments, [51, 152]);
  assert.equal(r.rows[0].unused, 117);
  assert.equal(r.paid, r.opening + r.interest);
});
test('remaining fixed budget rolls over after closing a loan; windfall is applied once', () => {
  const l = [
    { balance: 30, apr: 0, minimum: 10 },
    { balance: 100, apr: 0, minimum: 10 },
  ];
  const r = payoff(l, { ...opts, windfall: 30, month: 2 }, 'balance');
  assert.equal(r.months, 5);
  assert.equal(r.firstClosed, 2);
  assert.equal(r.interest, 0);
  assert.equal(r.rows[2].payments[1], 20);
  assert.throws(() => payoff(l, { ...opts, extra: -1 }, 'rate'));
});
