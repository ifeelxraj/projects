import test from 'node:test';
import assert from 'node:assert/strict';
import { fundPath } from './demo_account_unit_return.mjs';
test('a flat tape with a deposit or withdrawal changes wealth but never investment return', () => {
  for (const flow of [-2500, 0, 5000]) {
    const v = fundPath([250, 250, 250, 250, 250], flow, 2, 10000);
    assert.equal(v.scores.naive, flow);
    assert.equal(v.scores.twr, 0);
    assert.equal(v.scores.dietz, 0);
    assert.equal(v.scores.pnl, 0);
    assert.equal(v.rows[2].nav - v.rows[2].before, flow);
  }
});
test('value before and after the flow separately, keep residual cash and buy only whole shares', () => {
  const v = fundPath([100, 110, 99], 1100, 1, 10000);
  assert.equal(v.scores.preFlow, 11000);
  assert.equal(v.scores.postFlow, 12100);
  assert.equal(v.scores.end, 10890);
  assert.equal(v.scores.twr, -100);
  assert.equal(v.scores.pnl, -210);
  assert.equal(v.scores.dietz, -199);
  assert.equal(v.scores.naive, 890);
  const r = fundPath([175, 183, 186, 171], -1751, 2, 10000);
  for (const p of r.rows) assert.equal(p.cash + p.shares * p.price, p.nav);
  assert.ok(r.rows[2].cash < 186);
  assert.throws(() => fundPath([100, 2, 2], -1000, 1, 10000));
  assert.throws(() => fundPath([10, 11, 12], 0, 0, 10000));
});
