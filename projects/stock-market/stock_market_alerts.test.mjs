import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyAlerts, arm, sweep, disarm } from './stock_market_alerts.mjs';
import { bar, LAST, START } from './stock_market_tape.mjs';
test('a jump records the first eligible closing print, even if it reverses before the endpoint', () => {
  const scene = 'range',
    symbol = 'NILA',
    p = (t) => bar(symbol, scene, t).c;
  let start = START;
  while (!(p(start + 1) > p(start) && p(start + 15) < p(start + 1)) && start < LAST - 16)
    start++;
  assert.ok(start < LAST - 16);
  const bank = emptyAlerts(),
    a = arm(bank, scene, start, symbol, 'above', p(start + 1));
  assert.equal(a.hit, null);
  sweep(bank, scene, start, start + 15);
  assert.deepEqual(a.hit, { t: start + 1, price: p(start + 1) });
  sweep(bank, scene, start + 15, LAST);
  assert.equal(a.hit.t, start + 1);
  assert.equal(a.state, 'Triggered');
});
test('threshold and direction must be actionable; expiry, deletion and identity are independent', () => {
  const b = emptyAlerts(),
    scene = 'rotation',
    s = 'VYRA',
    p = bar(s, scene, START).c;
  for (const [direction, price] of [
    ['above', p],
    ['below', p + 5],
    ['above', p + 1],
    ['up', p + 5],
  ])
    assert.throws(() => arm(b, scene, START, s, direction, price));
  const a = arm(b, scene, START, s, 'below', 5);
  assert.throws(() => arm(b, scene, START, s, 'below', 5));
  sweep(b, scene, START, LAST);
  assert.equal(a.state, 'Expired');
  assert.equal(a.hit, null);
  disarm(b, a.id);
  assert.throws(() => disarm(b, a.id));
  assert.throws(() => arm(b, scene, LAST, s, 'below', 5));
  assert.notEqual(arm(b, scene, START, s, 'below', 5).id, a.id);
});
