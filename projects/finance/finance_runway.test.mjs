import test from 'node:test';
import assert from 'node:assert/strict';
import { sample, paise, validatePlan, projectPlan, csvPlan } from './finance_runway.mjs';
test('exact rupee import rejects coercion and sub-paise amounts', () => {
  assert.equal(paise('12.01'), 1201);
  assert.equal(paise('0.1'), 10);
  for (const v of [-1, '-12', '2e3', '2.001', '1,000', '']) assert.throws(() => paise(v));
});
test('outlay happens once; the what-if savings persist for each month', () => {
  const r = projectPlan(sample);
  assert.equal(r.base.rows.length, 13);
  assert.equal(r.alternative.end - r.base.end, sample.cut * 12);
  assert.equal(r.base.end, sample.opening + r.base.monthly * 12 - sample.oneOff);
  assert.equal(r.base.rows[5].outlay, sample.oneOff);
  assert.equal(r.base.rows[6].outlay, 0);
  assert.equal(csvPlan(sample).trim().split('\r\n').length, 14);
});
test('opening balances, equality, reserve breaches and unreached goals are distinct', () => {
  const p = {
    ...sample,
    opening: 100,
    reserve: 100,
    goal: 10,
    income: 0,
    essential: 0,
    flex: 10,
    cut: 10,
    oneOff: 0,
  };
  const r = projectPlan(p);
  assert.equal(r.base.breach, 1);
  assert.equal(r.alternative.breach, null);
  assert.equal(r.alternative.goalMonth, null);
  assert.equal(projectPlan({ ...p, opening: 110 }).base.goalMonth, 0);
  assert.equal(projectPlan({ ...p, opening: 99 }).base.breach, 0);
  for (const d of [
    { cut: 11 },
    { months: 0 },
    { income: 1.5 },
    { goal: 0 },
    { oneOffMonth: 15 },
    { note: 'private' },
  ])
    assert.throws(() => validatePlan({ ...p, ...d }));
});
