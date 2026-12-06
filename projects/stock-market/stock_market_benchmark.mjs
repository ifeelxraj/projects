import { bar, instrument, scenarios, LAST } from './stock_market_tape.mjs';
export const maxWindow = 90;
const int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b,
  nearest = (v, d) => Math.floor((v + d / 2) / d);
// All closes in paise. This OHLCV proxy assigns every share in a bar its closing price, not an unknown tick execution.
export function benchmarkBars(bars) {
  if (
    !Array.isArray(bars) ||
    !bars.length ||
    bars.length > maxWindow ||
    !bars.every(
      (b, k) =>
        int(b.t, 0, LAST) &&
        (!k || b.t === bars[k - 1].t + 1) &&
        int(b.c, 1, 2000000) &&
        int(b.v, 1, 1000000),
    )
  )
    throw RangeError(
      'Use consecutive, positive close and volume bars inside a single window.',
    );
  let shares = 0,
    notional = 0,
    sum = 0,
    above = 0,
    peak = bars[0];
  const rows = bars.map((b, k) => {
    shares += b.v;
    notional += b.c * b.v;
    sum += b.c;
    const relation = Math.sign(b.c * shares - notional);
    if (relation > 0) above++;
    if (b.v > peak.v) peak = b;
    return {
      t: b.t,
      close: b.c,
      volume: b.v,
      cumulative: shares,
      weighted: nearest(notional, shares),
      equal: nearest(sum, k + 1),
      relation,
    };
  });
  const last = rows.at(-1);
  return {
    rows,
    scores: {
      weighted: last.weighted,
      equal: last.equal,
      volume: shares,
      above,
      halfAt: rows.find((r) => 2 * r.cumulative >= shares).t,
      peakAt: peak.t,
    },
  };
}
export function runBenchmark(i) {
  if (
    !i ||
    !int(i.start, 0, LAST - maxWindow + 1) ||
    !int(i.length, 2, maxWindow) ||
    !Object.hasOwn(scenarios, i.scene)
  )
    throw RangeError('Choose a valid replay, start and length.');
  instrument(i.symbol);
  return benchmarkBars(
    Array.from({ length: i.length }, (_, k) => bar(i.symbol, i.scene, i.start + k)),
  );
}
