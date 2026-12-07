import test from 'node:test';
import assert from 'node:assert/strict';
import { tailMass, runTail } from './stock_market_tail_risk.mjs';
test('fractional boundary mass and earlier timestamps settle ties without inflating the tail', () => {
  const a = tailMass([11, 6, 6, -3], 40);
  assert.deepEqual(a.weights, [100, 60, 0, 0]);
  assert.equal(a.mass, 160);
  assert.equal(a.tailMean, 9);
  assert.equal(a.cutoff, 6);
  assert.equal(a.cutIndex, 1);
  assert.equal(tailMass([-1, -2], 100).tailMean, -2);
  assert.equal(tailMass([0, -1], 50).tailMean, 0);
});
test('the last admissible sample ends exactly at the closing bar; losses are signed paise per share', () => {
  const i = { symbol: 'VYRA', scene: 'rotation', start: 315, lag: 12, tail: 5 },
    r = runTail(i);
  assert.equal(r.rows.length, 48);
  assert.equal(r.rows.at(-1).exit, 374);
  assert.equal(r.scores.included, 3);
  for (const x of r.rows) assert.equal(x.entryPrice - x.exitPrice, x.loss);
  assert.equal(
    r.rows.reduce((s, x) => s + x.weight, 0),
    240,
  );
  for (const bad of [{ start: 316 }, { lag: 0 }, { tail: 51 }, { symbol: 'ABSENT' }])
    assert.throws(() => runTail({ ...i, ...bad }));
});
