import test from 'node:test';
import assert from 'node:assert/strict';
import { sample } from './finance_runway.mjs';
import { reserveDecision } from './finance_reserve_lab.mjs';
const flat = {
  ...sample,
  opening: 100,
  reserve: 100,
  income: 100,
  essential: 0,
  flex: 100,
  cut: 0,
  goal: 1,
  oneOff: 0,
  oneOffMonth: 1,
  months: 12,
};
test('minimum repairs every month, rounding up to a whole paisa', () => {
  const p = { ...flat, oneOff: 101, oneOffMonth: 2 };
  const r = reserveDecision(p, 51);
  assert.deepEqual([r.state, r.minimum, r.binding, r.shortfall], ['cut-needed', 51, 2, 0]);
  assert.deepEqual(
    [reserveDecision(p, 50).state, reserveDecision(p, 50).shortfall],
    ['cap-short', 1],
  );
});
test('opening shortfall cannot be cured retroactively and a goal must survive to horizon', () => {
  assert.equal(reserveDecision({ ...flat, opening: 99 }, 100).minimum, null);
  assert.equal(reserveDecision({ ...flat, opening: 101 }, 0).state, 'no-cut');
  assert.equal(
    reserveDecision({ ...flat, opening: 110, oneOff: 10, oneOffMonth: 12 }, 0).state,
    'cap-short',
  );
  assert.throws(() => reserveDecision(flat, 101));
});
