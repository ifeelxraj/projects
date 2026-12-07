import test from 'node:test';
import assert from 'node:assert/strict';
import { runSinking } from './finance_sinking_fund.mjs';
const ex = { goal: 'kit', months: 6, rate: 0, pause: 'last' };
test('a final-month pause needs five deposits and the one-paisa-smaller plan demonstrably misses', () => {
  const r = runSinking(ex);
  assert.equal(r.scores.required, 420000);
  assert.equal(r.scores.target, r.scores.end);
  assert.equal(r.scores.shortOne, 5);
  assert.equal(r.rows.at(-1).deposit, 0);
  assert.equal(r.scores.naive, 350000);
  assert.equal(r.scores.naiveEnd, 2050000);
});
test('interest is credited before each deposit; an already self-funding balance requires no deposit', () => {
  const r = runSinking({ ...ex, goal: 'desk', months: 60, rate: 100, pause: 'middle' });
  assert.equal(r.scores.required, 0);
  assert.equal(r.scores.shortOne, null);
  assert.equal(r.scores.paid, 0);
  const x = runSinking({ ...ex, goal: 'course', months: 9, rate: 37, pause: 'middle' });
  assert.equal(x.rows[0].interest, Math.floor((x.opening * 37) / 10000));
  assert.equal(x.skip, 5);
  assert.equal(x.rows[4].deposit, 0);
  assert.ok(x.scores.shortOne >= 1);
  assert.equal(x.scores.end, x.opening + x.scores.interest + x.scores.paid);
  for (const bad of [
    { months: 2 },
    { rate: -1 },
    { rate: 1.2 },
    { pause: 'weekly' },
    { goal: 'other' },
  ])
    assert.throws(() => runSinking({ ...ex, ...bad }));
});
