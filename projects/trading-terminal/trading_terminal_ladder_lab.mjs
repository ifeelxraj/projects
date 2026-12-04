import { fresh, place, balances, FEE } from './trading_terminal_exchange.mjs';
import { book, bar, TICK } from '../stock-market/stock_market_tape.mjs';
export const trainingCash = 300_000_000,
  trainingInventory = 2000; // fixed isolated teaching snapshot, not an account top-up.
export function ladderTicket(symbol, scene, t, side, recipe) {
  if (!['buy', 'sell'].includes(side)) throw Error('Choose buy or sell.');
  const levels = book(symbol, scene, t)[side === 'buy' ? 'asks' : 'bids'],
    sign = side === 'buy' ? 1 : -1;
  let qty,
    limit = null;
  switch (recipe) {
    case 'touch':
      qty = levels[0].qty;
      break;
    case 'walk':
      qty = levels[0].qty + levels[1].qty + 1;
      break;
    case 'sweep':
      qty = levels.reduce((n, l) => n + l.qty, 0) + 7;
      break;
    case 'rest':
      qty = levels[0].qty + 3;
      limit = levels[0].price - sign * TICK;
      break;
    case 'partial':
      qty = levels[0].qty + levels[1].qty + 2;
      limit = levels[1].price;
      break;
    default:
      throw Error('Unknown ladder exercise.');
  }
  return { symbol, side, qty, kind: limit === null ? 'market' : 'limit', limit };
}
export function ladderTrial(scene, t, ticket) {
  const s = fresh(scene);
  s.t = t;
  s.cash = trainingCash;
  if (ticket.side === 'sell')
    s.positions[ticket.symbol] = {
      qty: trainingInventory,
      cost: trainingInventory * bar(ticket.symbol, scene, t).c,
    };
  const o = place(s, ticket),
    b = balances(s),
    used = o.qty - o.remaining;
  return {
    state: o.status,
    filled: used,
    remaining: o.remaining,
    gross: o.amount,
    fees: used * FEE,
    levels: s.fills.length,
    cash: b.cash,
    locked: b.locked,
    sharesHeld: ticket.side === 'sell' ? b.holdings[0].qty - b.holdings[0].free : 0,
  };
}
