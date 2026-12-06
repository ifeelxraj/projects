import test from 'node:test';
import assert from 'node:assert/strict';
import { bracketLevels, firstTouch, runBracket } from './trading_terminal_bracket.mjs';
test('honour the opening price first, and represent both possible outcomes when both extremes touch', () => {
  const bands = { floor: 9900, cap: 10100 };
  assert.deepEqual(firstTouch({ o: 10000, h: 10100, l: 9900, c: 10010 }, bands), {
    low: 9900,
    high: 10100,
    reason: 'Both touched; order unknown',
  });
  assert.deepEqual(firstTouch({ o: 9800, h: 10150, l: 9780, c: 10100 }, bands), {
    low: 9800,
    high: 9800,
    reason: 'Stop at open',
  });
  assert.equal(firstTouch({ o: 10125, h: 10200, l: 9700, c: 9900 }, bands).high, 10125);
  assert.equal(firstTouch({ o: 10000, h: 10050, l: 9925, c: 10020 }, bands), null);
  assert.throws(() => firstTouch({ o: 10000, h: 9900, l: 9900, c: 10010 }, bands));
});
test('start checking after the entry close, freeze both exits and include fees on both legs', () => {
  assert.deepEqual(bracketLevels(10105, 1, 1), { floor: 10100, cap: 10110 });
  const i = { symbol: 'VYRA', scene: 'range', start: 344, stop: 4, take: 24 },
    r = runBracket(i);
  assert.equal(r.rows[0].note, 'Entered at close');
  assert.ok(r.scores.exitAt > 344);
  assert.equal(r.rows.at(-1).t, 374);
  for (const x of r.rows.filter((x) => x.t >= r.scores.exitAt)) {
    assert.equal(x.low, r.scores.low);
    assert.equal(x.high, r.scores.high);
  }
  assert.equal(r.scores.lowNet, r.scores.low - r.entry - 20);
  for (const bad of [{ start: 345 }, { stop: 0 }, { take: 2.5 }])
    assert.throws(() => runBracket({ ...i, ...bad }));
});
