import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, place } from './trading_terminal_exchange.mjs';
import { runExitDepth } from './trading_terminal_exit_depth.mjs';
test('counterfactual liquidations agree with real isolated paper IOC tickets, including fees on partial fills', () => {
  const i = { symbol: 'VYRA', scene: 'rotation', start: 94, qty: 950 },
    r = runExitDepth(i),
    enter = fresh(i.scene);
  enter.t = i.start;
  enter.cash = 1000000000;
  const ticket = (side, qty) => ({
    symbol: i.symbol,
    side,
    qty,
    limit: null,
    kind: 'market',
  });
  place(enter, ticket('buy', i.qty));
  const bought = enter.positions[i.symbol].qty;
  assert.equal(r.scores.bought, bought);
  assert.equal(r.scores.entry, 1000000000 - enter.cash);
  assert.ok(r.scores.missed > 0);
  for (const row of r.rows) {
    const test = fresh(i.scene);
    test.t = row.t;
    test.positions[i.symbol] = { ...enter.positions[i.symbol] };
    const bank = test.cash;
    place(test, ticket('sell', bought));
    assert.equal(row.cashOut, test.cash - bank);
    const outstanding = test.positions[i.symbol].qty;
    assert.equal(row.sellable, bought - outstanding);
    assert.equal(row.net, outstanding ? null : test.cash - bank - r.scores.entry);
  }
});
test('last observation is tradable and a tiny position always has full visible exit size', () => {
  const i = { symbol: 'NILA', scene: 'range', start: 343, qty: 1 },
    r = runExitDepth(i);
  assert.equal(r.rows.at(-1).t, 373);
  assert.equal(r.scores.fullWindows, 30);
  for (const v of [{ start: 344 }, { qty: -1 }, { qty: 2001 }, { scene: 'live' }])
    assert.throws(() => runExitDepth({ ...i, ...v }));
});
