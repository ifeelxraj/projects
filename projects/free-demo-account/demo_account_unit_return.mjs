import { bar, instrument, scenarios, START } from '../stock-market/stock_market_tape.mjs';
export const fundCapital = 10000000,
  fundWindow = 60;
const B = BigInt;
// Round a signed rational return to basis points just once, nearest with ties away from zero.
function bps(n, d) {
  if (d <= 0n) throw RangeError('Non-positive valuation denominator.');
  const sign = n < 0n ? -1n : 1n,
    out = Number(sign * ((2n * sign * n * 10000n + d) / (2n * d)));
  if (!Number.isSafeInteger(out)) throw RangeError('Return exceeds representable bounds.');
  return out;
}
export function fundPath(prices, amount, at, capital = fundCapital) {
  if (
    !Array.isArray(prices) ||
    prices.length < 3 ||
    prices.length > 61 ||
    !prices.every((v) => Number.isSafeInteger(v) && v > 0 && v <= 2000000) ||
    !Number.isInteger(at) ||
    at < 1 ||
    at >= prices.length - 1 ||
    !Number.isSafeInteger(capital) ||
    capital <= 0 ||
    capital > fundCapital ||
    !Number.isSafeInteger(amount) ||
    amount < -capital / 2 ||
    amount > capital
  )
    throw RangeError('Use positive close marks and a bounded single intra-window flow.');
  let shares = Math.floor(capital / prices[0]),
    cash = capital % prices[0],
    preFlow = null,
    postFlow = null;
  const rows = prices.map((price, k) => {
    const before = shares * price + cash,
      flow = k === at ? amount : 0,
      nav = before + flow;
    if (!Number.isSafeInteger(nav) || nav <= 0)
      throw RangeError('The flow must leave positive, representable account equity.');
    if (k === at) {
      preFlow = before;
      postFlow = nav;
      shares = Math.floor(nav / price);
      cash = nav % price;
    }
    const investedFlow = k >= at ? amount : 0,
      pnl = nav - capital - investedFlow,
      naive = bps(B(nav) - B(capital), B(capital)),
      twr =
        k < at
          ? naive
          : bps(B(preFlow) * B(nav) - B(capital) * B(postFlow), B(capital) * B(postFlow)),
      dietz =
        k === 0
          ? 0
          : bps(
              B(pnl) * B(k),
              B(capital) * B(k) + B(investedFlow) * B(Math.max(0, k - at)),
            );
    return { k, price, flow, before, nav, shares, cash, pnl, naive, twr, dietz };
  });
  const last = rows.at(-1);
  return {
    rows,
    scores: {
      end: last.nav,
      pnl: last.pnl,
      naive: last.naive,
      twr: last.twr,
      dietz: last.dietz,
      preFlow,
      postFlow,
      endShares: last.shares,
    },
  };
}
export function runUnitReturn(i) {
  if (
    !i ||
    !Object.hasOwn(scenarios, i.scene) ||
    !Number.isInteger(i.flow) ||
    i.flow < -50000 ||
    i.flow > 100000
  )
    throw RangeError('Choose a replay and a bounded whole-INR flow.');
  instrument(i.symbol);
  return fundPath(
    Array.from({ length: fundWindow + 1 }, (_, k) => bar(i.symbol, i.scene, START + k).c),
    i.flow * 100,
    i.at,
  );
}
