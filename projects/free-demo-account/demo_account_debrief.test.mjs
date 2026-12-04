import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fresh,
  place,
  cancel,
  advance,
  CAPITAL,
} from '../trading-terminal/trading_terminal_exchange.mjs';
import { book, bar } from '../stock-market/stock_market_tape.mjs';
import { debrief } from './demo_account_debrief.mjs';
const buy = (qty, limit = null) => ({
  symbol: 'VYRA',
  side: 'buy',
  kind: limit === null ? 'market' : 'limit',
  qty,
  limit,
});
test('worked 10-share round trip separates movement, execution cost and fees to the paise', () => {
  const s = fresh();
  place(s, buy(10));
  const first = bar('VYRA', s.scene, s.t).c;
  advance(s, 5);
  place(s, { ...buy(10), side: 'sell' });
  const r = debrief(s, CAPITAL);
  assert.equal(r.markMove, (bar('VYRA', s.scene, s.t).c - first) * 10);
  assert.deepEqual([r.markMove, r.spreadPaid, r.fees, r.net], [-150, 300, 200, -650]);
  assert.equal(r.filledShares, 20);
  assert.equal(r.checks.roundTrip.fill, 2);
  assert.equal(r.checks.walked, null);
  assert.ok(r.drawdown.loss >= 650);
});
test('evidence checks require different fill prices in one minute, flat inventory and a real release', () => {
  const s = fresh(),
    size = book('VYRA', s.scene, s.t).asks[0].qty;
  place(s, buy(size + 1));
  const r = debrief(s, CAPITAL);
  assert.equal(r.checks.walked.order, 1);
  assert.equal(r.checks.roundTrip, null);
  const o = place(s, buy(3, 5));
  assert.equal(debrief(s, CAPITAL).checks.released, null);
  cancel(s, o.id);
  assert.deepEqual(debrief(s, CAPITAL).checks.released, {
    order: o.id,
    shares: 3,
    symbol: 'VYRA',
  });
});
test('drawdown uses an earlier peak, not end value or an unordered min-max range', () => {
  const s = fresh(),
    t = s.t;
  s.trail = [
    { t, equity: CAPITAL - 100 },
    { t: t + 1, equity: CAPITAL + 5000 },
    { t: t + 2, equity: CAPITAL + 3000 },
    { t: t + 3, equity: CAPITAL + 9000 },
  ];
  assert.deepEqual(debrief(s, CAPITAL).drawdown, {
    loss: 2000,
    bps: 0,
    from: t + 1,
    to: t + 2,
  });
});
