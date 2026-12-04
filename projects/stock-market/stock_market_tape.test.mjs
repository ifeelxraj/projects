import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scenarios,
  instruments,
  START,
  LAST,
  TICK,
  history,
  bar,
  aggregate,
  book,
  overview,
  bulletin,
  time,
} from './stock_market_tape.mjs';
test('every fictional tape is positive, on tick, ordered and OHLC-consistent', () => {
  for (const scene in scenarios)
    for (const a of instruments) {
      const h = history(a.symbol, scene, LAST);
      assert.equal(h.length, 375);
      for (const [n, b] of h.entries()) {
        assert.equal(b.t, n);
        for (const k of ['o', 'h', 'l', 'c']) assert.ok(b[k] > 0 && b[k] % TICK === 0);
        assert.ok(b.l <= Math.min(b.o, b.c) && b.h >= Math.max(b.o, b.c) && b.v > 0);
        if (n) assert.equal(b.o, h[n - 1].c);
      }
    }
});
test('only the revealed prefix contributes to price, VWAP, events and partial candles', () => {
  const s = 'rotation',
    h = history('VYRA', s, START),
    g = aggregate(h, 15),
    last = g.at(-1);
  assert.equal(last.t, 90);
  assert.equal(last.end, 94);
  assert.equal(
    last.v,
    h.slice(90).reduce((a, b) => a + b.v, 0),
  );
  assert.equal(last.c, h[94].c);
  assert.equal(
    last.vwap,
    Math.round(
      h.reduce((n, b) => n + (b.h + b.l + b.c) * b.v, 0) /
        (3 * h.reduce((n, b) => n + b.v, 0)),
    ),
  );
  assert.equal(time(0), '09:15');
  assert.equal(time(LAST), '15:29');
  assert.ok(bulletin(79).every((e) => e.tick <= 79));
  assert.equal(overview(s, 90)[0].price, bar('VYRA', s, 90).c);
  assert.throws(() => history('VYRA', 'else', 10));
  assert.throws(() => bar('VYRA', s, -1));
});
test('liquidity is finite, ordered and can be depleted independently on one side', () => {
  const s = 'rotation',
    a = book('VYRA', s, 34),
    first = a.asks[0];
  assert.ok(first.price > a.bids[0].price);
  for (let i = 1; i < 5; i++) {
    assert.ok(
      a.asks[i].price > a.asks[i - 1].price && a.bids[i].price < a.bids[i - 1].price,
    );
  }
  const b = book('VYRA', s, 34, { [first.key]: first.qty });
  assert.equal(b.asks[0].qty, 0);
  assert.deepEqual(a.bids, b.bids);
  assert.notDeepEqual(history('VYRA', s, 34), history('VYRA', 'range', 34));
});
