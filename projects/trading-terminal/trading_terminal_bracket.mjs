import {
  bar,
  instrument,
  scenarios,
  LAST,
  TICK,
} from '../stock-market/stock_market_tape.mjs';
import { FEE } from './trading_terminal_exchange.mjs';
export const bracketHorizon = 30;
const bp = (x) => Number.isInteger(x) && x >= 1 && x <= 500;
// Tick rounding is outwards: a protective stop never moves closer by rounding, nor does a profit target.
export function bracketLevels(entry, stop, take) {
  if (
    !Number.isSafeInteger(entry) ||
    entry < 100 ||
    entry > 2000000 ||
    entry % TICK ||
    !bp(stop) ||
    !bp(take)
  )
    throw RangeError('Use a tick-aligned entry and positive whole-basis-point distances.');
  return {
    floor: Math.floor((entry * (10000 - stop)) / (10000 * TICK)) * TICK,
    cap: Math.ceil((entry * (10000 + take)) / (10000 * TICK)) * TICK,
  };
}
// For a long position, the open precedes either intrabar extreme. OHLC does not order the high and low.
export function firstTouch(b, { floor, cap }) {
  if (
    !b ||
    ![b.o, b.h, b.l, b.c, floor, cap].every((x) => Number.isSafeInteger(x) && x > 0) ||
    b.l > Math.min(b.o, b.c) ||
    b.h < Math.max(b.o, b.c) ||
    floor >= cap
  )
    throw RangeError('Use a coherent OHLC bar and ordered barriers.');
  if (b.o <= floor || b.o >= cap)
    return {
      low: b.o,
      high: b.o,
      reason: b.o <= floor ? 'Stop at open' : 'Target at open',
    };
  const down = b.l <= floor,
    up = b.h >= cap;
  if (down && up) return { low: floor, high: cap, reason: 'Both touched; order unknown' };
  if (down || up) {
    const price = down ? floor : cap;
    return { low: price, high: price, reason: down ? 'Stop touched' : 'Target touched' };
  }
  return null;
}
export function runBracket(i) {
  if (
    !i ||
    !Object.hasOwn(scenarios, i.scene) ||
    !Number.isInteger(i.start) ||
    i.start < 0 ||
    i.start > LAST - bracketHorizon
  )
    throw RangeError('Select a complete replay window.');
  instrument(i.symbol);
  const entry = bar(i.symbol, i.scene, i.start).c,
    levels = bracketLevels(entry, i.stop, i.take);
  let result = null;
  const rows = Array.from({ length: bracketHorizon + 1 }, (_, k) => {
    const t = i.start + k,
      b = bar(i.symbol, i.scene, t);
    let note = k === 0 ? 'Entered at close' : 'Holding';
    if (result) note = 'Already exited';
    else if (k) {
      const hit =
        firstTouch(b, levels) ??
        (k === bracketHorizon ? { low: b.c, high: b.c, reason: 'Window close' } : null);
      if (hit) {
        result = { ...hit, t };
        note = hit.reason;
      }
    }
    return {
      t,
      o: b.o,
      h: b.h,
      l: b.l,
      c: b.c,
      low: result?.low ?? b.c,
      high: result?.high ?? b.c,
      note,
    };
  });
  return {
    entry,
    levels,
    rows,
    reason: result.reason,
    scores: {
      stop: levels.floor,
      target: levels.cap,
      exitAt: result.t,
      low: result.low,
      high: result.high,
      lowNet: result.low - entry - 2 * FEE,
      highNet: result.high - entry - 2 * FEE,
    },
  };
}
