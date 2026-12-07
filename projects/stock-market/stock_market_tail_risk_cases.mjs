import assert from 'node:assert/strict';
import { history, instruments, scenarios, LAST } from './stock_market_tape.mjs';
import { runTail, sampleCount, maxLag } from './stock_market_tail_risk.mjs';
export const deskStudy = {
  key: 'tailrisk',
  slug: 'stock-market',
  stem: 'stock_market_tail_risk',
  prefix: 'R',
  count: 2496,
  title: 'Historical loss tail',
  subtitle:
    'Inspect which overlapping one-share holding windows contribute to a completed sample’s loss tail.',
  fields: [
    {
      key: 'symbol',
      label: 'Instrument',
      options: instruments.map((a) => ({ value: a.symbol, label: a.name })),
    },
    {
      key: 'scene',
      label: 'Replay',
      options: Object.entries(scenarios).map(([value, label]) => ({ value, label })),
    },
    {
      key: 'start',
      label: 'First entry · minute',
      min: 0,
      max: LAST - sampleCount + 1 - maxLag,
    },
    { key: 'lag', label: 'Holding period · minutes', min: 1, max: maxLag },
    { key: 'tail', label: 'Upper loss tail · %', min: 1, max: 50 },
  ],
  run: runTail,
  make: cases,
  check: checkTail,
};
function* cases() {
  let k = 0;
  for (const { symbol } of instruments)
    for (const scene of Object.keys(scenarios))
      for (const start of [0, 12, 24, 45, 62, 80, 94, 118, 151, 182, 214, 252, 315])
        for (const lag of [1, 5])
          for (const tail of [5, 10, 15, 25]) {
            const inputs = { symbol, scene, start, lag, tail };
            yield {
              id: 'R-' + String(++k).padStart(4, '0'),
              inputs,
              expected: runTail(inputs).scores,
            };
          }
}
// Independent histogram: find the level enclosing the required mass. Mean tail loss equals that level plus all excess above it / tail mass.
export function checkTail(c) {
  const i = c.inputs,
    n = sampleCount,
    series = history(i.symbol, i.scene, i.start + n - 1 + i.lag).slice(i.start),
    L = series.slice(0, n).map((x, j) => x.c - series[j + i.lag].c),
    hist = new Map();
  for (const v of L) hist.set(v, 1 + (hist.get(v) ?? 0));
  const mass = BigInt(n * i.tail);
  let upper = 0,
    cutoff;
  for (const v of [...hist.keys()].sort((a, b) => b - a)) {
    if (BigInt((upper + hist.get(v)) * 100) >= mass) {
      cutoff = v;
      break;
    }
    upper += hist.get(v);
  }
  const tied = L.map((v, j) => (v === cutoff ? j : -1)).filter((j) => j >= 0),
    included = Math.ceil((n * i.tail) / 100),
    cutStart = i.start + tied[included - upper - 1],
    excess = L.reduce((x, v) => x + BigInt(Math.max(0, v - cutoff)), 0n),
    numer = BigInt(cutoff) * mass + 100n * excess,
    sign = numer < 0n ? -1n : 1n,
    v = sign * numer,
    mean = Number(sign * (v / mass + BigInt((v % mass) * 2n >= mass))),
    worst = Math.max(...L);
  assert.deepEqual(c.expected, {
    cutoff,
    tailMean: mean,
    worst,
    worstStart: i.start + L.indexOf(worst),
    cutStart,
    included,
    losing: L.filter((v) => v > 0).length,
  });
  return c;
}
