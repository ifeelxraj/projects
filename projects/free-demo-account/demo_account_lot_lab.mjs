import {
  fresh,
  place,
  advance,
  balances,
} from '../trading-terminal/trading_terminal_exchange.mjs';
import { bar, LAST, START } from '../stock-market/stock_market_tape.mjs';
// An isolated, long-only worked statement, never a mutation to a live or remembered account.
export function lotStatement({ symbol, scene, t, first, second, sell }) {
  if (
    !Number.isInteger(t) ||
    t < START ||
    t + 6 > LAST ||
    ![first, second, sell].every(Number.isInteger) ||
    first < 1 ||
    second < 1 ||
    first + second > 30 ||
    sell < 0 ||
    sell > first + second
  )
    throw RangeError('Use two small purchase lots and a legal exit during the replay.');
  const s = fresh(scene);
  s.t = t;
  s.trail = [{ t, equity: s.cash }];
  function order(side, qty) {
    place(s, { symbol, side, kind: 'market', qty, limit: null });
  }
  order('buy', first);
  advance(s, 1);
  order('buy', second);
  advance(s, 5);
  if (sell) order('sell', sell);
  const b = balances(s),
    p = s.positions[symbol];
  return {
    mark: bar(symbol, scene, s.t).c,
    cash: b.cash,
    remaining: p.qty,
    basis: p.cost,
    realised: b.realised,
    unrealised: b.unrealised,
    fees: b.fees,
    equity: b.equity,
    fills: s.fills.map(({ t, side, qty, price, fee }) => ({ t, side, qty, price, fee })),
  };
}
