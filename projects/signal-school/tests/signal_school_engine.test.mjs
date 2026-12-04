import test from 'node:test';
import assert from 'node:assert/strict';
import { measure, address, evaluate, verifyCase } from '../signal_school_engine.mjs';
import { load, published } from '../signal_school_check.mjs';
test('raw evidence uses exact units, ratios, inclusive boundaries, linear luminance and intersecting windows', () => {
  assert.deepEqual(measure('contrast', [400, 50]), [45000, 100]);
  assert.deepEqual(measure('overlap', [80, 110, 95, 132]), [15, 1]);
  assert.deepEqual(measure('overlap', [80, 90, 90, 110]), [0, 1]);
  assert.deepEqual(measure('pct', [2, 3]), [200, 3]);
  assert.deepEqual(measure('permille', [12, 800]), [12000, 800]);
  const c = { rules: [{ id: 'quota', op: 'pct', side: 'min' }] };
  assert.equal(evaluate(c, { limits: [67] }, [[2, 3]])[0].ok, false);
  assert.equal(evaluate(c, { limits: [75] }, [[3, 4]])[0].ok, true);
  for (const [op, v] of [
    ['net', [2, 3]],
    ['pct', [3, 0]],
    ['pct', [4, 3]],
    ['sum', [1, NaN]],
    ['contrast', [30, 90]],
    ['max', [1.2, 3]],
    ['overlap', [80, 90, 120, 100]],
  ])
    assert.throws(() => measure(op, v));
});
test('case addresses are bounded data, not filesystem paths', () => {
  assert.deepEqual(address('solar.panel.128'), ['solar', 'panel', 128]);
  for (const x of [
    'solar.a.000',
    'solar.b.129',
    '../../etc/passwd',
    'x.y.22',
    'x.z.002 more',
  ])
    assert.throws(() => address(x));
});
test('published courses are complete, identified and offer six distinct real briefs', async () => {
  for (const key of await published()) {
    const c = await load(key);
    assert.equal(c.id, key);
    assert.equal(new Set(c.missions.map((m) => m.name)).size, 6);
    assert.equal(c.rules.length, 7);
  }
});
