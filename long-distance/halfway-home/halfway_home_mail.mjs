import { lookup } from './halfway_home_atlas.mjs';
import { signal } from './halfway_home_signals.mjs';
const reachable = new WeakMap();
// A fabricated nibble pair can put a courier inside a wall or beyond a terminal position.
function legal(route, pair) {
  if (!Number.isInteger(pair) || pair < 0 || pair > 255) return false;
  let seen = reachable.get(route);
  if (!seen) {
    seen = new Set([route.start]);
    for (const here of seen) {
      if (here === route.goal) continue;
      for (let d = 0; d < 4; d++) seen.add(signal(route, here, d));
    }
    reachable.set(route, seen);
  }
  return seen.has(pair);
}
export function ticket(route, pair, recipient) {
  if (![0, 1].includes(recipient) || !legal(route, pair))
    throw Error('That turn is not reachable on this route.');
  return `hh1.${route.id}.${pair.toString(16).padStart(2, '0')}.${recipient ? 'a' : 'i'}`;
}
export function openTicket(value) {
  const match =
    typeof value === 'string' &&
    /^hh1\.([a-z]+-[0-9]{2})\.([0-9a-f]{2})\.([ai])$/.exec(value);
  if (!match || match[0] !== value) throw Error('This is not a Halfway Home ticket.');
  const route = lookup(match[1]),
    pair = parseInt(match[2], 16),
    seat = match[3] === 'a' ? 1 : 0;
  if (!legal(route, pair))
    throw Error('That turn is not reachable on this route. Ask for a fresh ticket.');
  return { route, pair, seat };
}
