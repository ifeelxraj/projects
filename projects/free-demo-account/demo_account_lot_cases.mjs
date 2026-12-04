import assert from 'node:assert/strict';
import {
  instruments,
  scenarios,
  START,
  book,
  bar,
} from '../stock-market/stock_market_tape.mjs';
import { lotStatement } from './demo_account_lot_lab.mjs';
export function* lotCases() {
  let i = 0;
  for (const { symbol } of instruments)
    for (const scene of Object.keys(scenarios))
      for (let j = 0; j < 13; j++)
        for (const [first, second] of [
          [3, 4],
          [7, 9],
          [11, 13],
          [17, 12],
          [19, 8],
        ])
          for (const thirds of [0, 1, 2, 3]) {
            const lot = {
                symbol,
                scene,
                t: START + 22 * j,
                first,
                second,
                sell: Math.floor(((first + second) * thirds) / 3),
              },
              { fills, ...expected } = lotStatement(lot);
            yield { id: 'A-' + String(++i).padStart(4, '0'), lot, expected };
          }
}
// These small orders always fit level one. Check that precondition against the actual tape before applying the exact fraction.
export function checkLot(c) {
  const { symbol, scene, t, first, second, sell } = c.lot;
  function amount(minute, side, n) {
    const l = book(symbol, scene, minute)[side][0];
    assert.ok(n <= l.qty);
    return BigInt(n) * BigInt(l.price);
  }
  const total = first + second,
    remaining = total - sell,
    purchases = amount(t, 'asks', first) + amount(t + 1, 'asks', second),
    proceeds = amount(t + 6, 'bids', sell),
    paid = purchases + BigInt(total * 10),
    released = (paid * BigInt(sell)) / BigInt(total),
    basis = paid - released,
    fees = (total + sell) * 10,
    realised = proceeds - BigInt(sell * 10) - released,
    mark = bar(symbol, scene, t + 6).c,
    asset = BigInt(mark * remaining),
    cash = 100000000n - purchases + proceeds - BigInt(fees);
  assert.deepEqual(c.expected, {
    mark,
    cash: Number(cash),
    remaining,
    basis: Number(basis),
    realised: Number(realised),
    unrealised: Number(asset - basis),
    fees,
    equity: Number(cash + asset),
  });
  return c;
}
