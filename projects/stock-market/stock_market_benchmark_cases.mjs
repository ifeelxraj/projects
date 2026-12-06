import assert from 'node:assert/strict';
import { instruments, scenarios, history, LAST } from './stock_market_tape.mjs';
import { runBenchmark, maxWindow } from './stock_market_benchmark.mjs';
export const deskStudy = {
  key: 'benchmark',
  slug: 'stock-market',
  prefix: 'V',
  stem: 'stock_market_benchmark',
  count: 1200,
  title: 'Volume benchmark',
  subtitle:
    'Separate a minute-weighted close from a share-weighted close and find the half-volume print.',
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
    { key: 'start', label: 'Entry minute · 0 = 09:15', min: 0, max: LAST - maxWindow + 1 },
    { key: 'length', label: 'Observed closes', min: 2, max: maxWindow },
  ],
  run: runBenchmark,
  make: cases,
  check: checkBenchmark,
};
function* cases() {
  let n = 0;
  for (const { symbol } of instruments)
    for (const scene of Object.keys(scenarios))
      for (const start of [0, 14, 37, 62, 94, 118, 151, 192, 233, 285])
        for (const length of [5, 12, 25, 45, 90]) {
          const inputs = { symbol, scene, start, length };
          yield {
            id: 'V-' + String(++n).padStart(4, '0'),
            inputs,
            expected: runBenchmark(inputs).scores,
          };
        }
}
// Recheck the stored result from the raw slice. At every mark sum signed deviations of ALL earlier prices from the current close.
export function checkBenchmark(c) {
  const i = c.inputs,
    b = history(i.symbol, i.scene, i.start + i.length - 1).slice(i.start),
    dot = b.reduce((s, x) => s + BigInt(x.c) * BigInt(x.v), 0n),
    qty = b.reduce((s, x) => s + BigInt(x.v), 0n),
    sum = b.reduce((s, x) => s + BigInt(x.c), 0n),
    round = (a, d) => Number(a / d + BigInt(2n * (a % d) >= d));
  let above = 0;
  for (let k = 1; k < b.length; k++) {
    const diff = b.slice(0, k).reduce((s, x) => s + BigInt(b[k].c - x.c) * BigInt(x.v), 0n);
    if (diff > 0n) above++;
  }
  let remaining = qty,
    halfAt = null;
  for (const x of b) {
    remaining -= BigInt(x.v);
    if (halfAt === null && 2n * remaining <= qty) halfAt = x.t;
  }
  assert.deepEqual(c.expected, {
    weighted: round(dot, qty),
    equal: round(sum, BigInt(b.length)),
    volume: Number(qty),
    above,
    halfAt,
    peakAt: b.find((x) => x.v === Math.max(...b.map((p) => p.v))).t,
  });
  return c;
}
