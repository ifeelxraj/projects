import test from 'node:test';
import assert from 'node:assert/strict';
import { reliefLedger, runLotRelief } from './demo_account_lot_relief.mjs';
test('different realised and open gains always reconcile to the same cash-and-mark gain', () => {
  const r = reliefLedger(
    [1000, 1200, 1150, 1100],
    [
      { j: 0, delta: 2 },
      { j: 1, delta: 1 },
      { j: 2, delta: -1 },
    ],
  );
  assert.deepEqual(r.scores, {
    units: 2,
    fees: 40,
    net: 110,
    fifoReal: 130,
    lifoReal: -70,
    poolReal: 64,
    fifoBasis: 2220,
    lifoBasis: 2020,
    poolBasis: 2154,
  });
  for (const x of r.rows)
    for (const k of ['fifo', 'lifo', 'pool']) assert.equal(x.real[k] + x.open[k], x.net);
});
test('selling every share releases the residual paisa; no shorts or duplicate events', () => {
  const i = { symbol: 'NILA', scene: 'range', start: 340, schedule: 'flat' },
    v = runLotRelief(i);
  assert.equal(v.scores.units, 0);
  for (const k of ['fifo', 'lifo', 'pool']) {
    assert.equal(v.scores[k + 'Basis'], 0);
    assert.equal(v.scores[k + 'Real'], v.scores.net);
  }
  assert.throws(() => reliefLedger([1000], [{ j: 0, delta: -1 }]));
  assert.throws(() =>
    reliefLedger(
      [1000],
      [
        { j: 0, delta: 1 },
        { j: 0, delta: 1 },
      ],
    ),
  );
  assert.throws(() => runLotRelief({ ...i, start: 341 }));
});
