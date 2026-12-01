import { stops } from './sidewalk_post_stops.mjs';
export const trails = [...new Set(stops.map((s) => s.trail))];
const byId = new Map(stops.map((s) => [s.id, s]));
export const stopById = (id) => byId.get(id);
export function fromStop(id) {
  const first = byId.get(id);
  if (!first) throw Error('Choose a stop from this edition.');
  const trail = stops.filter((s) => s.trail === first.trail),
    i = trail.indexOf(first);
  return trip(
    Array.from(
      { length: Math.min(3, trail.length) },
      (_, n) => trail[(i + n) % trail.length].id,
    ),
  );
}
export function trip(ids, blue = 0, gold = 0, seat = 'blue') {
  if (
    !Array.isArray(ids) ||
    ids.length < 1 ||
    ids.length > 3 ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !byId.has(id)) ||
    [blue, gold].some(
      (mask) => !Number.isInteger(mask) || mask < 0 || mask >= 2 ** ids.length,
    ) ||
    !['blue', 'gold'].includes(seat)
  )
    throw Error('That walk is incomplete or from another edition.');
  return { ids: [...ids], blue, gold, seat };
}
export function mark(t, i) {
  if (!Number.isInteger(i) || i < 0 || i >= t.ids.length)
    throw Error('Choose a stop on your route.');
  return { ...t, [t.seat]: t[t.seat] ^ (1 << i) };
}
export const partner = (t) => ({ ...t, seat: t.seat === 'blue' ? 'gold' : 'blue' });
export function pack(t) {
  trip(t.ids, t.blue, t.gold, t.seat);
  return ['w1', t.ids.join('~'), t.blue, t.gold, t.seat].join('.');
}
export function unpack(code) {
  const m = /^w1\.([a-z~-]+)\.([0-7])\.([0-7])\.(blue|gold)$/.exec(code);
  if (!m || m[0] !== code) throw Error('Not a Sidewalk Post route. Ask for a fresh route.');
  return trip(m[1].split('~'), +m[2], +m[3], m[4]);
}
export const complete = (t) => (t.blue & t.gold) === (1 << t.ids.length) - 1;
