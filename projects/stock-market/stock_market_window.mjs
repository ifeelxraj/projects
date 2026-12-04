import { bar, checkTick, LAST, TICK } from './stock_market_tape.mjs';
import { emptyAlerts, arm, sweep } from './stock_market_alerts.mjs';
// A historical reading exercise: only closes can fire an alert. A wick is useful evidence, not a fill.
export function windowDecision({ symbol, scene, start, minutes, direction, offset }) {
  checkTick(start);
  if (
    start === LAST ||
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 60 ||
    !Number.isInteger(offset) ||
    offset < 1 ||
    offset > 500
  )
    throw RangeError('Use an open replay with 1–60 minutes and a positive tick offset.');
  const initial = bar(symbol, scene, start).c,
    target = initial + (direction === 'above' ? 1 : -1) * offset * TICK,
    through = Math.min(LAST, start + minutes),
    bank = emptyAlerts(),
    a = arm(bank, scene, start, symbol, direction, target);
  sweep(bank, scene, start, through);
  const bars = Array.from({ length: through - start }, (_, i) =>
    bar(symbol, scene, start + 1 + i),
  );
  const above = direction === 'above',
    touch = (v) => (above ? v >= target : v <= target),
    wick = bars.find((b) => touch(above ? b.h : b.l)),
    end = bars.at(-1).c;
  return {
    target,
    through,
    first: a.hit?.t ?? null,
    price: a.hit?.price ?? null,
    wick: wick?.t ?? null,
    end,
    state: a.hit ? (touch(end) ? 'held' : 'reversed') : wick ? 'wick-only' : 'untouched',
    bars,
  };
}
