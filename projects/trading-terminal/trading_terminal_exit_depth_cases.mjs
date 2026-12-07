import assert from 'node:assert/strict';
import {
  instruments,
  scenarios,
  LAST,
  bar,
  book,
} from '../stock-market/stock_market_tape.mjs';
import { FEE } from './trading_terminal_exchange.mjs';
import { runExitDepth, exitWindow } from './trading_terminal_exit_depth.mjs';
export const deskStudy = {
  key: 'exitdepth',
  slug: 'trading-terminal',
  stem: 'trading_terminal_exit_depth',
  prefix: 'X',
  count: 2496,
  title: 'Executable break-even',
  subtitle:
    'Compare a close-price mark to a fee-inclusive, fully executable exit across visible depth.',
  fields: [
    {
      key: 'symbol',
      label: 'Paper instrument',
      options: instruments.map((a) => ({ value: a.symbol, label: a.name })),
    },
    {
      key: 'scene',
      label: 'Replay',
      options: Object.entries(scenarios).map(([value, label]) => ({ value, label })),
    },
    { key: 'start', label: 'Market-entry minute', min: 0, max: LAST - exitWindow - 1 },
    { key: 'qty', label: 'Requested shares', min: 1, max: 2000 },
  ],
  run: runExitDepth,
  make: cases,
  check: checkExitDepth,
};
function* cases() {
  let k = 0;
  for (const { symbol } of instruments)
    for (const scene of Object.keys(scenarios))
      for (const start of [0, 12, 24, 45, 62, 80, 94, 118, 151, 182, 214, 252, 343])
        for (const qty of [8, 25, 60, 120, 210, 400, 650, 950]) {
          const inputs = { symbol, scene, start, qty };
          yield {
            id: 'X-' + String(++k).padStart(4, '0'),
            inputs,
            expected: runExitDepth(inputs).scores,
          };
        }
}
// Convert capacity to cumulative breakpoints. Integrate their clipped intervals, including the per-share fee in each marginal price.
export function checkExitDepth(c) {
  const i = c.inputs;
  function curve(n, levels, fee) {
    let cap = 0n,
      total = 0n;
    const clip = (q) => (q < n ? q : n);
    for (const l of levels) {
      const end = cap + BigInt(l.qty);
      total += (clip(end) - clip(cap)) * (BigInt(l.price) + fee);
      cap = end;
    }
    return [clip(cap), total];
  }
  const req = BigInt(i.qty),
    fee = BigInt(FEE),
    [held, cost] = curve(req, book(i.symbol, i.scene, i.start).asks, fee),
    windows = [];
  let firstMark = null;
  for (let t = i.start + 1; t <= i.start + exitWindow; t++) {
    const [n, cash] = curve(held, book(i.symbol, i.scene, t).bids, -fee);
    if (firstMark === null && (BigInt(bar(i.symbol, i.scene, t).c) - fee) * held >= cost)
      firstMark = t;
    if (n === held) windows.push([t, Number(cash - cost)]);
  }
  const bestNet = windows.length ? Math.max(...windows.map((x) => x[1])) : null;
  assert.deepEqual(c.expected, {
    bought: Number(held),
    missed: Number(req - held),
    entry: Number(cost),
    fullWindows: windows.length,
    firstFlat: windows.find((x) => x[1] >= 0)?.[0] ?? null,
    firstMark,
    bestNet,
    bestAt: windows.find((x) => x[1] === bestNet)?.[0] ?? null,
  });
  return c;
}
