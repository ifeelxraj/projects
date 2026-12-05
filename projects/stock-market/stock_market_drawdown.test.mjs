import test from 'node:test';
import assert from 'node:assert/strict';
import {
  principal,
  runDrawdown,
  measureDrawdown,
  markPortfolio,
} from './stock_market_drawdown.mjs';
import { bar } from './stock_market_tape.mjs';
const calc = (v) => measureDrawdown(v.map((nav, t) => ({ t, nav }))).scores;
test('matches the worst percentage peak and trough, not the largest absolute loss', () => {
  const v = calc([100, 70, 200, 160, 200, 203]);
  assert.deepEqual(v, {
    bps: 3000,
    peak: 0,
    trough: 1,
    recovered: 2,
    end: 203,
    returnBps: 10300,
  });
  assert.deepEqual(calc([100, 100, 90, 90, 100, 90]), {
    bps: 1000,
    peak: 0,
    trough: 2,
    recovered: 4,
    end: 90,
    returnBps: -1000,
  });
  assert.equal(calc([90, 100, 91]).recovered, null);
  assert.deepEqual(calc([11, 12, 17]), {
    bps: 0,
    peak: 0,
    trough: 0,
    recovered: 0,
    end: 17,
    returnBps: 5455,
  });
});
test('sub-basis-point loss witnesses are chosen by exact ratio even if the published bps tie', () => {
  const x = calc([1000000, 999999, 1100000, 1099998]);
  assert.equal(x.bps, 0);
  assert.equal(x.peak, 2);
  assert.equal(x.trough, 3);
});
test('integer holdings plus uninvested cash reproduce every minute; both 0% and 100% are valid', () => {
  for (const weight of [0, 20, 95, 100]) {
    const i = { pair: 'grid', scene: 'rotation', start: 94, weight },
      r = runDrawdown(i);
    assert.equal(r.trace[0].nav, principal);
    assert.equal(r.trace.length, 61);
    if (!weight) assert.equal(r.lots[0], 0);
    if (weight === 100) assert.equal(r.lots[1], 0);
    for (const v of r.trace)
      assert.equal(
        v.nav,
        r.cash + r.lots.reduce((s, q, k) => s + q * bar(r.symbols[k], i.scene, v.t).c, 0),
      );
  }
  for (const bad of [
    { start: 315 },
    { weight: 1.5 },
    { pair: 'unknown' },
    { scene: 'real' },
  ])
    assert.throws(() =>
      markPortfolio({ pair: 'care', scene: 'range', start: 0, weight: 50, ...bad }),
    );
  for (const bad of [
    [],
    [{ t: 1, nav: 0 }],
    [
      { t: 0, nav: 100 },
      { t: 2, nav: 99 },
    ],
  ])
    assert.throws(() => measureDrawdown(bad));
});
