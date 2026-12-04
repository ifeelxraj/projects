import assert from 'node:assert/strict';
import { instruments, scenarios, START, LAST, TICK, bar } from './stock_market_tape.mjs';
import { windowDecision } from './stock_market_window.mjs';
export function* windowCases() {
  let i = 0;
  for (const { symbol } of instruments)
    for (const scene of Object.keys(scenarios))
      for (let point = 0; point < 26; point++)
        for (const direction of ['above', 'below'])
          for (const offset of [1, 6, 14, 29, 56]) {
            const window = {
              symbol,
              scene,
              start: START + 11 * point,
              minutes: 15,
              direction,
              offset,
            };
            const { bars, ...expected } = windowDecision(window);
            yield { id: 'M-' + String(++i).padStart(4, '0'), window, expected };
          }
}
export function checkWindow(c) {
  const { symbol, scene, start, minutes, direction, offset } = c.window;
  const sign = direction === 'above' ? 1 : -1,
    target = bar(symbol, scene, start).c + sign * TICK * offset,
    through = Math.min(LAST, start + minutes);
  let first = null,
    wick = null,
    price = null,
    end;
  for (let t = start + 1; t <= through; t++) {
    const b = bar(symbol, scene, t);
    end = b.c;
    if (wick === null && sign * ((sign === 1 ? b.h : b.l) - target) >= 0) wick = t;
    if (first === null && sign * (end - target) >= 0) {
      first = t;
      price = end;
    }
  }
  assert.deepEqual(c.expected, {
    target,
    through,
    first,
    price,
    wick,
    end,
    state:
      first === null
        ? wick === null
          ? 'untouched'
          : 'wick-only'
        : sign * (end - target) >= 0
          ? 'held'
          : 'reversed',
  });
  return c;
}
