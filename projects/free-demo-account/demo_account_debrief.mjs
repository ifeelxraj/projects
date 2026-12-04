import { bar, START } from '../stock-market/stock_market_tape.mjs';
// Compare a confirmed fill with the close of that SAME minute, not a future or order-arrival price.
export function debrief(session, capital) {
  const { scene, fills, orders, trail } = session;
  let spreadPaid = 0,
    fees = 0,
    netShares = 0;
  const shares = new Map(),
    groups = new Map();
  let roundTrip = null,
    walked = null;
  for (const f of fills) {
    const sign = f.side === 'buy' ? 1 : -1;
    spreadPaid += sign * (f.price - bar(f.symbol, scene, f.t).c) * f.qty;
    fees += f.fee;
    netShares += f.qty;
    const qty = (shares.get(f.symbol) ?? 0) + sign * f.qty;
    shares.set(f.symbol, qty);
    if (f.side === 'sell' && qty === 0 && roundTrip === null)
      roundTrip = { symbol: f.symbol, fill: f.id, t: f.t };
    const key = f.order + ':' + f.t,
      prior = groups.get(key);
    if (prior !== undefined && prior !== f.price && walked === null)
      walked = { order: f.order, symbol: f.symbol, t: f.t };
    groups.set(key, f.price);
  }
  let peak = capital,
    peakAt = START,
    worst = { loss: 0, bps: 0, from: START, to: START };
  for (const p of trail) {
    if (p.equity > peak) {
      peak = p.equity;
      peakAt = p.t;
    }
    const loss = peak - p.equity;
    if (loss > worst.loss)
      worst = { loss, bps: Math.round((loss * 10000) / peak), from: peakAt, to: p.t };
  }
  const net = trail.at(-1).equity - capital,
    release = orders.find(
      (o) => o.kind === 'limit' && o.status === 'Cancelled' && o.remaining > 0,
    );
  return {
    filledShares: netShares,
    spreadPaid,
    fees,
    net,
    markMove: net + spreadPaid + fees,
    drawdown: worst,
    checks: {
      walked,
      roundTrip,
      released: release
        ? { order: release.id, shares: release.remaining, symbol: release.symbol }
        : null,
    },
  };
}
