import test from 'node:test';
import assert from 'node:assert/strict';
import { windowDecision } from './stock_market_window.mjs';
import { LAST, START } from './stock_market_tape.mjs';
const q = {
  symbol: 'VYRA',
  scene: 'rotation',
  start: START,
  minutes: 5,
  direction: 'below',
  offset: 16,
};
test('record the first eligible close rather than the endpoint or intrabar wick', () => {
  const d = windowDecision(q);
  assert.equal(d.target, 133450);
  assert.equal(d.first, START + 2);
  assert.equal(d.price, 133355);
  assert.equal(d.state, 'reversed');
  assert.equal(d.bars[0].t, START + 1);
});
test('a forward window clips to the closing print; out-of-range requests do not rewind it', () => {
  assert.equal(windowDecision({ ...q, start: LAST - 1 }).bars.length, 1);
  for (const change of [
    { minutes: 0 },
    { start: LAST },
    { direction: 'either' },
    { offset: 0 },
  ])
    assert.throws(() => windowDecision({ ...q, ...change }));
});
