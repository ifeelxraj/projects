import { charts, wiring } from './lantern_relay_atlas.mjs';
const goals = new Set(charts.map(([goal]) => goal));
export const indices = (mask) =>
  Array.from({ length: 12 }, (_, i) => i).filter((i) => (mask >> i) & 1);
export const owner = (i) => ((Math.floor(i / 4) + (i % 4)) % 2 ? 'Sun' : 'Moon');
export const other = (seat) => (seat === 'Moon' ? 'Sun' : 'Moon');
export const sky = (keys) => indices(keys).reduce((lights, i) => lights ^ wiring[i], 0);
// XOR is its own inverse. Index all 4096 nightly switch combinations once, not once per hint.
const answers = new Map();
for (let keys = 0; keys < 4096; keys++) answers.set(sky(keys), keys);
export function table(goal = charts[0][0], keys = 0, seat = 'Moon') {
  if (
    !goals.has(goal) ||
    !Number.isInteger(keys) ||
    keys < 0 ||
    keys > 4095 ||
    !['Moon', 'Sun'].includes(seat)
  )
    throw Error('Unrecognized lantern pass. Ask for a new one.');
  return { goal, keys, seat };
}
export function flip(t, i) {
  if (!Number.isInteger(i) || i < 0 || i > 11 || owner(i) !== t.seat)
    throw Error('That switch belongs to the other seat.');
  return table(t.goal, t.keys ^ (1 << i), t.seat);
}
export function remaining(t) {
  return indices(answers.get(t.goal) ^ t.keys);
}
export function pass(t) {
  return table(t.goal, t.keys, other(t.seat));
}
export function stamp(t) {
  table(t.goal, t.keys, t.seat);
  return [
    'v1',
    t.goal.toString(16).padStart(3, '0'),
    t.keys.toString(16).padStart(3, '0'),
    t.seat === 'Moon' ? 'm' : 's',
  ].join('.');
}
export function unstamp(code) {
  const m = /^v1\.([a-f0-9]{3})\.([a-f0-9]{3})\.([ms])$/.exec(code);
  if (!m || m[0] !== code) throw Error('That is not a Lantern Relay pass.');
  return table(parseInt(m[1], 16), parseInt(m[2], 16), m[3] === 'm' ? 'Moon' : 'Sun');
}
