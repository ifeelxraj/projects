import assert from 'node:assert/strict';
import {
  instruments,
  scenarios,
  LAST,
  TICK,
  history,
} from '../stock-market/stock_market_tape.mjs';
import { FEE } from './trading_terminal_exchange.mjs';
import { runBracket, bracketHorizon } from './trading_terminal_bracket.mjs';
export const deskStudy = {
  key: 'bracket',
  slug: 'trading-terminal',
  prefix: 'B',
  stem: 'trading_terminal_bracket',
  count: 1200,
  title: 'Bracket exit bounds',
  subtitle:
    'Read the range of possible exits without assuming which price a candle touched first.',
  fields: [
    {
      key: 'symbol',
      label: 'Long one virtual share',
      options: instruments.map((a) => ({ value: a.symbol, label: a.name })),
    },
    {
      key: 'scene',
      label: 'Replay',
      options: Object.entries(scenarios).map(([value, label]) => ({ value, label })),
    },
    { key: 'start', label: 'Entry close · minute', min: 0, max: LAST - bracketHorizon },
    { key: 'stop', label: 'Stop below entry · bp', min: 1, max: 500 },
    { key: 'take', label: 'Target above entry · bp', min: 1, max: 500 },
  ],
  run: runBracket,
  make: cases,
  check: checkBracket,
};
function* cases() {
  let n = 0;
  for (const { symbol } of instruments)
    for (const scene of Object.keys(scenarios))
      for (const start of [1, 45, 94, 183, 344])
        for (const stop of [4, 8, 16, 32, 64])
          for (const take of [4, 24]) {
            const inputs = { symbol, scene, start, stop, take };
            yield {
              id: 'B-' + String(++n).padStart(4, '0'),
              inputs,
              expected: runBracket(inputs).scores,
            };
          }
}
// Independent paths: open-high-low-close and open-low-high-close. Traverse each until its first exit.
export function checkBracket(c) {
  const i = c.inputs,
    bars = history(i.symbol, i.scene, i.start + bracketHorizon).slice(i.start),
    entry = BigInt(bars[0].c),
    tick = BigInt(TICK),
    den = 10000n * tick,
    n = entry * BigInt(10000 + i.take),
    target = Number((n / den + BigInt(n % den !== 0n)) * tick),
    stop = Number(((entry * BigInt(10000 - i.stop)) / den) * tick);
  function walk(highFirst) {
    for (const b of bars.slice(1)) {
      if (b.o >= target || b.o <= stop) return [b.t, b.o];
      for (const price of highFirst ? [b.h, b.l, b.c] : [b.l, b.h, b.c]) {
        if (price >= target) return [b.t, target];
        if (price <= stop) return [b.t, stop];
      }
    }
    const last = bars.at(-1);
    return [last.t, last.c];
  }
  const a = walk(true),
    b = walk(false);
  assert.equal(a[0], b[0]);
  const low = Math.min(a[1], b[1]),
    high = Math.max(a[1], b[1]);
  assert.deepEqual(c.expected, {
    stop,
    target,
    exitAt: a[0],
    low,
    high,
    lowNet: Number(BigInt(low) - entry - 2n * BigInt(FEE)),
    highNet: Number(BigInt(high) - entry - 2n * BigInt(FEE)),
  });
  return c;
}
