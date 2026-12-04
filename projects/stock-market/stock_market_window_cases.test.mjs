import test from 'node:test';
import assert from 'node:assert/strict';
import { windowCases, checkWindow } from './stock_market_window_cases.mjs';
test('all 24 tapes have distinct start/side/threshold challenges, verified against raw OHLC', () => {
  const inputs = new Set(),
    states = new Set();
  for (const c of windowCases()) {
    checkWindow(c);
    inputs.add(JSON.stringify(c.window));
    states.add(c.expected.state);
  }
  assert.equal(inputs.size, 6240);
  assert.equal(states.size, 4);
});
