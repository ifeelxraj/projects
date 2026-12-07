import { bar, instrument, scenarios, LAST } from '../stock-market/stock_market_tape.mjs';
import { FEE } from '../trading-terminal/trading_terminal_exchange.mjs';
export const reliefWindow = 34,
  tradeOffsets = [0, 4, 11, 17, 28];
export const programs = {
  trim: { label: 'Trim twice', trades: [8, 5, -4, 9, -6] },
  stagger: { label: 'Staggered entries', trades: [3, 14, -6, 5, -9] },
  rotate: { label: 'Rotate most of a lot', trades: [12, 7, -14, 20, -8] },
  flat: { label: 'End flat', trades: [11, 5, -7, 9, -18] },
  reload: { label: 'Close and reload', trades: [6, 7, -13, 10, -4] },
  small: { label: 'Small mixed lots', trades: [1, 2, -1, 3, -2] },
  split: { label: 'Split disposals', trades: [10, 13, -8, 17, -19] },
  carry: { label: 'Large carried lot', trades: [22, 3, -9, 7, -2] },
};
const methods = ['fifo', 'lifo', 'pool'];
function release(lots, q, last) {
  let amount = 0;
  while (q) {
    const j = last ? lots.length - 1 : 0,
      l = lots[j],
      take = Math.min(l.units, q);
    amount += take * l.unitCost;
    l.units -= take;
    q -= take;
    if (!l.units) lots.splice(j, 1);
  }
  return amount;
}
// Use the same cash transactions for every method. Allocation changes ONLY the split between realised and open gain.
export function reliefLedger(prices, events) {
  if (
    !Array.isArray(prices) ||
    !prices.length ||
    prices.length > 100 ||
    !prices.every((p) => Number.isSafeInteger(p) && p > FEE && p <= 2000000) ||
    !Array.isArray(events) ||
    events.length > 40 ||
    !events.every(
      (e) =>
        e &&
        Number.isInteger(e.j) &&
        e.j >= 0 &&
        e.j < prices.length &&
        Number.isInteger(e.delta) &&
        e.delta !== 0 &&
        Math.abs(e.delta) <= 1000,
    )
  )
    throw RangeError(
      'Use bounded close marks and one legal signed share quantity per trade.',
    );
  const schedule = new Map(events.map((e) => [e.j, e.delta]));
  if (schedule.size !== events.length) throw RangeError('Use one trade per close.');
  const book = { fifo: [], lifo: [] },
    basis = { fifo: 0, lifo: 0, pool: 0 },
    real = { fifo: 0, lifo: 0, pool: 0 };
  let cash = 0,
    fees = 0,
    units = 0;
  const rows = prices.map((px, j) => {
    const change = schedule.get(j) ?? 0;
    if (change > 0) {
      const unitCost = px + FEE,
        cost = change * unitCost;
      for (const k of ['fifo', 'lifo']) book[k].push({ units: change, unitCost });
      for (const k of methods) basis[k] += cost;
      cash -= cost;
    } else if (change < 0) {
      const q = -change;
      if (q > units) throw RangeError('Cannot relieve more shares than currently owned.');
      const proceeds = q * (px - FEE),
        allocated = {
          fifo: release(book.fifo, q, false),
          lifo: release(book.lifo, q, true),
          pool: Math.floor((basis.pool * q) / units),
        };
      for (const k of methods) {
        basis[k] -= allocated[k];
        real[k] += proceeds - allocated[k];
      }
      cash += proceeds;
    }
    units += change;
    fees += Math.abs(change) * FEE;
    const open = Object.fromEntries(methods.map((k) => [k, units * px - basis[k]]));
    return {
      j,
      px,
      change,
      units,
      cash,
      fees,
      basis: { ...basis },
      real: { ...real },
      open,
      net: cash + units * px,
    };
  });
  const e = rows.at(-1);
  return {
    rows,
    scores: {
      units,
      fees,
      net: e.net,
      fifoReal: real.fifo,
      lifoReal: real.lifo,
      poolReal: real.pool,
      fifoBasis: basis.fifo,
      lifoBasis: basis.lifo,
      poolBasis: basis.pool,
    },
  };
}
export function runLotRelief(i) {
  if (
    !i ||
    !Object.hasOwn(scenarios, i.scene) ||
    !Object.hasOwn(programs, i.schedule) ||
    !Number.isInteger(i.start) ||
    i.start < 0 ||
    i.start > LAST - reliefWindow
  )
    throw RangeError('Choose an instrument, listed schedule and complete replay window.');
  instrument(i.symbol);
  return reliefLedger(
    Array.from(
      { length: reliefWindow + 1 },
      (_, j) => bar(i.symbol, i.scene, i.start + j).c,
    ),
    programs[i.schedule].trades.map((delta, k) => ({ j: tradeOffsets[k], delta })),
  );
}
