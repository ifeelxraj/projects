import {
  instrument,
  bar,
  book,
  scenarios,
  LAST,
} from '../stock-market/stock_market_tape.mjs';
import { FEE } from './trading_terminal_exchange.mjs';
export const exitWindow = 30;
// Sweep best-to-worst visible levels. Each prospective exit sees its OWN fresh snapshot, not the leftovers of an earlier hypothetical liquidation.
function sweep(levels, requested) {
  let remaining = requested,
    gross = 0;
  for (const l of levels) {
    const q = Math.min(remaining, l.qty);
    gross += q * l.price;
    remaining -= q;
    if (!remaining) break;
  }
  return { qty: requested - remaining, gross };
}
export function runExitDepth(i) {
  if (
    !i ||
    !Object.hasOwn(scenarios, i.scene) ||
    !Number.isInteger(i.start) ||
    i.start < 0 ||
    i.start > LAST - exitWindow - 1 ||
    !Number.isInteger(i.qty) ||
    i.qty < 1 ||
    i.qty > 2000
  )
    throw RangeError('Choose a tradable replay window and a bounded positive share count.');
  instrument(i.symbol);
  const a = sweep(book(i.symbol, i.scene, i.start).asks, i.qty),
    entry = a.gross + a.qty * FEE,
    rows = Array.from({ length: exitWindow }, (_, j) => {
      const t = i.start + j + 1,
        close = bar(i.symbol, i.scene, t).c,
        levels = book(i.symbol, i.scene, t).bids,
        s = sweep(levels, a.qty),
        cashOut = s.gross - FEE * s.qty;
      return {
        t,
        close,
        capacity: levels.reduce((v, l) => v + l.qty, 0),
        sellable: s.qty,
        cashOut,
        net: s.qty === a.qty ? cashOut - entry : null,
        marked: a.qty * (close - FEE) - entry,
      };
    });
  const complete = rows.filter((r) => r.net !== null),
    best = complete.reduce((a, b) => (!a || b.net > a.net ? b : a), null);
  return {
    rows,
    scores: {
      bought: a.qty,
      missed: i.qty - a.qty,
      entry,
      fullWindows: complete.length,
      firstFlat: complete.find((r) => r.net >= 0)?.t ?? null,
      firstMark: rows.find((r) => r.marked >= 0)?.t ?? null,
      bestNet: best?.net ?? null,
      bestAt: best?.t ?? null,
    },
  };
}
