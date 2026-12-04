import { LAST, TICK, bar, checkTick } from './stock_market_tape.mjs';
// Alerts are virtual session annotations. They never call a delivery service or submit orders.
export const emptyAlerts = () => ({ next: 1, entries: [] });
export function arm(bank, scene, t, symbol, direction, target) {
  const mark = bar(symbol, scene, t).c;
  if (t === LAST)
    throw Error('The replay is closed. Start a new session before arming an alert.');
  if (
    !Number.isSafeInteger(target) ||
    target < TICK ||
    target > 100_000_000 ||
    target % TICK ||
    !['above', 'below'].includes(direction)
  )
    throw Error('Choose above/below and a target on the ₹0.05 price grid.');
  if (direction === 'above' ? target <= mark : target >= mark)
    throw Error('Place the alert beyond the current close in the chosen direction.');
  if (bank.entries.length >= 24)
    throw Error('Remove an old alert before adding another (24 per desk).');
  if (
    bank.entries.some(
      (a) =>
        a.state === 'Armed' &&
        a.symbol === symbol &&
        a.direction === direction &&
        a.target === target,
    )
  )
    throw Error('That price alert is already armed.');
  const a = {
    id: bank.next++,
    symbol,
    direction,
    target,
    armedAt: t,
    state: 'Armed',
    hit: null,
  };
  bank.entries.push(a);
  return a;
}
export function sweep(bank, scene, from, through) {
  checkTick(from);
  checkTick(through);
  if (through < from) throw Error('Alert replay cannot rewind.');
  for (const a of bank.entries) {
    if (a.state !== 'Armed') continue;
    for (let t = Math.max(from, a.armedAt) + 1; t <= through; t++) {
      const price = bar(a.symbol, scene, t).c;
      if (a.direction === 'above' ? price >= a.target : price <= a.target) {
        a.state = 'Triggered';
        a.hit = { t, price };
        break;
      }
    }
    if (through === LAST && a.state === 'Armed') a.state = 'Expired';
  }
}
export function disarm(bank, id) {
  const i = bank.entries.findIndex((a) => a.id === id);
  if (i < 0) throw Error('No such alert on this desk.');
  bank.entries.splice(i, 1);
}
