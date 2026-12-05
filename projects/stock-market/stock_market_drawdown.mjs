import { bar, scenarios, LAST } from './stock_market_tape.mjs';
// Buy whole shares once at the reference close. The leftover from EACH allocation stays as cash.
export const principal = 10000000,
  horizon = 60;
export const pairs = Object.freeze({
  grid: ['VYRA', 'NILA'],
  care: ['REVA', 'TULA'],
  freight: ['ARVO', 'OMBR'],
  staples: ['KESR', 'NILA'],
  network: ['MORI', 'VYRA'],
});
const ratio = (n, d) => Math.sign(n) * Math.floor((Math.abs(n) * 10000 + d / 2) / d) || 0;
export function markPortfolio(i) {
  if (
    !i ||
    !Object.hasOwn(pairs, i.pair) ||
    !Object.hasOwn(scenarios, i.scene) ||
    !Number.isInteger(i.weight) ||
    i.weight < 0 ||
    i.weight > 100 ||
    !Number.isInteger(i.start) ||
    i.start < 0 ||
    i.start > LAST - horizon
  )
    throw RangeError(
      'Choose a listed pair, replay, valid whole-percent weight and complete 60-minute window.',
    );
  const symbols = pairs[i.pair],
    first = symbols.map((s) => bar(s, i.scene, i.start).c),
    lots = first.map((px, k) =>
      Math.floor((principal * (k ? 100 - i.weight : i.weight)) / (100 * px)),
    ),
    cash = principal - lots.reduce((s, q, k) => s + q * first[k], 0);
  const rows = Array.from({ length: horizon + 1 }, (_, n) => {
    const t = i.start + n,
      closes = symbols.map((s) => bar(s, i.scene, t).c),
      nav = cash + lots[0] * closes[0] + lots[1] * closes[1];
    return { t, closes, nav };
  });
  return { symbols: [...symbols], lots, cash, rows };
}
// Before converting to rounded basis points, compare exact fractions by cross multiplication.
// With NAV bounded to 50 million paise these products and all mark calculations are safe integers.
export function measureDrawdown(rows) {
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    !rows.every(
      (r, j) =>
        Number.isSafeInteger(r.nav) &&
        r.nav > 0 &&
        r.nav <= 50000000 &&
        Number.isSafeInteger(r.t) &&
        (!j || r.t === rows[j - 1].t + 1),
    )
  )
    throw RangeError('Use positive, bounded NAV at consecutive minutes.');
  const initial = rows[0];
  let high = initial,
    peak = initial,
    trough = initial,
    drop = 0;
  const trace = rows.map((r) => {
    if (r.nav > high.nav) high = r;
    const loss = high.nav - r.nav;
    if (loss * peak.nav > drop * high.nav) {
      drop = loss;
      peak = high;
      trough = r;
    }
    return { ...r, high: high.nav, drawdown: ratio(loss, high.nav) };
  });
  const last = rows.at(-1),
    recovered = rows.find((r) => r.t >= trough.t && r.nav >= peak.nav)?.t ?? null;
  return {
    trace,
    scores: {
      bps: ratio(drop, peak.nav),
      peak: peak.t,
      trough: trough.t,
      recovered,
      end: last.nav,
      returnBps: ratio(last.nav - initial.nav, initial.nav),
    },
  };
}
export function runDrawdown(i) {
  const marked = markPortfolio(i),
    { trace, scores } = measureDrawdown(marked.rows);
  return { symbols: marked.symbols, lots: marked.lots, cash: marked.cash, trace, scores };
}
