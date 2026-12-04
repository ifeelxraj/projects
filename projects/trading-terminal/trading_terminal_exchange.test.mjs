import test from 'node:test';
import assert from 'node:assert/strict';
import { book, LAST } from '../stock-market/stock_market_tape.mjs';
import {
  fresh,
  balances,
  place,
  advance,
  cancel,
  working,
  CAPITAL,
  FEE,
  fillsCSV,
} from './trading_terminal_exchange.mjs';
const buy = (qty, limit = null) => ({
  symbol: 'VYRA',
  side: 'buy',
  kind: limit === null ? 'market' : 'limit',
  qty,
  limit,
});
const sell = (qty, limit = null) => ({ ...buy(qty, limit), side: 'sell' });
function ledger(s) {
  const b = balances(s);
  assert.equal(b.equity - CAPITAL, b.realised + b.unrealised);
  assert.ok(b.free >= 0 && b.cash >= b.locked);
  assert.ok(b.holdings.every((p) => p.free >= 0 && p.cost >= 0 && p.qty >= p.free));
  const sum = s.fills.reduce(
    (n, f) => n + (f.side === 'buy' ? -1 : 1) * f.price * f.qty - f.fee,
    CAPITAL,
  );
  assert.equal(b.cash, sum);
}
test('walks the visible ladder, pays fees and never reuses consumed size in one minute', () => {
  const s = fresh(),
    [a, b] = book('VYRA', s.scene, s.t).asks,
    o = place(s, buy(a.qty + 2));
  assert.equal(o.status, 'Filled');
  assert.deepEqual(
    s.fills.map((f) => [f.qty, f.price]),
    [
      [a.qty, a.price],
      [2, b.price],
    ],
  );
  place(s, buy(1));
  assert.equal(s.fills.at(-1).price, b.price);
  assert.equal(s.cash, CAPITAL - (a.qty * a.price + 3 * b.price) - (a.qty + 3) * FEE);
  ledger(s);
});
test('market remainder expires, limit remainder reserves at its limit and cancellation releases it', () => {
  const s = fresh(),
    q = book('KESR', s.scene, s.t).asks,
    depth = q.reduce((n, l) => n + l.qty, 0);
  const ioc = place(s, { ...buy(depth + 3), symbol: 'KESR' });
  assert.equal(ioc.status, 'IOC cancelled');
  assert.equal(ioc.remaining, 3);
  const o = place(s, { ...buy(4, q.at(-1).price), symbol: 'KESR' });
  assert.equal(o.status, 'Working');
  assert.equal(balances(s).locked, 4 * (o.limit + FEE));
  cancel(s, o.id);
  assert.equal(balances(s).locked, 0);
  assert.throws(() => cancel(s, o.id));
  ledger(s);
});
test('buy and sell reservations stop overcommit and failed orders do not mutate the desk', () => {
  const s = fresh();
  place(s, buy(10));
  place(s, sell(9, 500000));
  place(s, buy(350, 120000));
  const before = JSON.stringify(s);
  for (const o of [
    sell(2),
    buy(900, 120000),
    buy(1, 12341),
    buy(0.5),
    { ...buy(1), symbol: 'XXX' },
    { ...buy(1), kind: 'short' },
  ])
    assert.throws(() => place(s, o));
  assert.equal(JSON.stringify(s), before);
  ledger(s);
});
test('price then time priority for crossing DAY orders; final session expires reservations', () => {
  const s = fresh(),
    symbol = 'KESR',
    depth = book(symbol, s.scene, s.t).asks;
  place(s, { ...buy(depth.reduce((n, l) => n + l.qty, 0)), symbol });
  const next = book(symbol, s.scene, s.t + 1).asks[0],
    p = next.price + 1000;
  const lo = place(s, { ...buy(1, p), symbol }),
    first = place(s, { ...buy(1, p + 5), symbol }),
    second = place(s, { ...buy(1, p + 5), symbol });
  advance(s, 1);
  assert.deepEqual(
    s.fills.filter((f) => f.t === s.t).map((f) => f.order),
    [first.id, second.id, lo.id],
  );
  assert.equal(s.fills.at(-1).price, next.price);
  const never = place(s, buy(2, 5));
  while (s.t < LAST) advance(s, 15);
  assert.equal(never.status, 'Expired');
  assert.ok(!s.orders.some(working));
  assert.throws(() => place(s, buy(1)));
  ledger(s);
});
test('weighted-cost sale uses carried paise; complete exit reconciles realised returns and CSV', () => {
  const s = fresh();
  place(s, buy(7));
  advance(s, 1);
  place(s, buy(4));
  advance(s, 5);
  place(s, sell(3));
  ledger(s);
  place(s, sell(8));
  ledger(s);
  assert.equal(s.positions.VYRA.cost, 0);
  assert.equal(balances(s).unrealised, 0);
  assert.ok(fillsCSV(s).includes('Time IST'));
  assert.equal(s.trail.at(-1).equity, s.cash);
});
