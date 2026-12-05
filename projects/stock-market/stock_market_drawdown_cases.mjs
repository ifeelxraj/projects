import assert from 'node:assert/strict';
import { bar, LAST, scenarios } from './stock_market_tape.mjs';
import { pairs, principal, horizon, runDrawdown } from './stock_market_drawdown.mjs';
export const drawdownStudy = {
  key: 'drawdown',
  prefix: 'P',
  count: 840,
  slug: 'stock-market',
  stem: 'stock_market_drawdown',
  title: 'Portfolio drawdown bench',
  subtitle: 'Trace a 60-minute portfolio from high water to trough and recovery.',
  fields: [
    {
      key: 'pair',
      label: 'Two-asset basket',
      options: Object.entries(pairs).map(([value, s]) => ({ value, label: s.join(' + ') })),
    },
    {
      key: 'scene',
      label: 'Fictional replay',
      options: Object.entries(scenarios).map(([value, label]) => ({ value, label })),
    },
    { key: 'start', label: 'Starting minute · 0 = 09:15 IST', min: 0, max: LAST - horizon },
    { key: 'weight', label: 'First asset allocation · %', min: 0, max: 100 },
  ],
};
export function* drawdownCases() {
  let k = 0;
  for (const pair of Object.keys(pairs))
    for (const scene of Object.keys(scenarios))
      for (const start of [0, 31, 74, 114, 163, 217, 300])
        for (const weight of [10, 20, 30, 40, 50, 60, 75, 90]) {
          const inputs = { pair, scene, start, weight };
          yield {
            id: 'P-' + String(++k).padStart(4, '0'),
            inputs,
            expected: runDrawdown(inputs).scores,
          };
        }
}
// Separate O(n²) oracle. Exhaustively score ordered peak/trough pairs, using rational BigInts.
// Trough-major scan with a strict update settles ties at earliest trough then earliest peak.
export function checkDrawdown(c) {
  const { pair, scene, start, weight } = c.inputs,
    [a, b] = pairs[pair],
    capital = BigInt(principal),
    open = [a, b].map((s) => BigInt(bar(s, scene, start).c)),
    slices = [
      (BigInt(weight) * capital) / 100n,
      capital - (BigInt(weight) * capital) / 100n,
    ],
    shares = slices.map((n, j) => n / open[j]),
    cash = slices.reduce((sum, n, j) => sum + (n % open[j]), 0n),
    nav = Array.from({ length: 1 + horizon }, (_, k) => {
      const t = start + k;
      return (
        cash +
        shares[0] * BigInt(bar(a, scene, t).c) +
        shares[1] * BigInt(bar(b, scene, t).c)
      );
    });
  assert.equal(nav[0], capital);
  let p = 0,
    q = 0,
    debt = 0n,
    den = nav[0];
  for (let t = 1; t < nav.length; t++)
    for (let j = 0; j < t; j++) {
      const diff = nav[j] - nav[t];
      if (diff * den > debt * nav[j]) {
        p = j;
        q = t;
        debt = diff;
        den = nav[j];
      }
    }
  function bps(n, d) {
    const v = (n < 0n ? -n : n) * 10000n,
      k = v / d + BigInt(2n * (v % d) >= d);
    return Number(n < 0n ? -k : k);
  }
  const later = nav.findIndex((n, t) => t >= q && n >= nav[p]);
  assert.deepEqual(c.expected, {
    bps: bps(debt, den),
    peak: start + p,
    trough: start + q,
    recovered: later < 0 ? null : start + later,
    end: Number(nav.at(-1)),
    returnBps: bps(nav.at(-1) - capital, capital),
  });
  return c;
}
