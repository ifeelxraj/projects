import test from 'node:test';
import assert from 'node:assert/strict';
import { ladderCases, checkLadder } from './trading_terminal_ladder_cases.mjs';
test('training tickets cover both sides of every clock/book with no duplicate executable input', () => {
  const rows = new Set(),
    states = new Set();
  for (const c of ladderCases()) {
    checkLadder(c);
    rows.add(JSON.stringify([c.t, c.scene, c.ticket]));
    states.add(c.expected.state);
  }
  assert.equal(rows.size, 6240);
  assert.equal(states.size, 4);
});
