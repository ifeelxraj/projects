import { wall } from './date_night_zones.mjs';

export function within(hour, from, to) {
  return from === to
    ? true
    : from < to
      ? hour >= from && hour < to
      : hour >= from || hour < to;
}
export function suggestions(
  start,
  home,
  away,
  rangeA = [9, 22],
  rangeB = [9, 22],
  count = 3,
) {
  const first = Math.ceil(start / 1800000) * 1800000,
    out = [];
  for (let i = 0; i < 96 && out.length < count; i++) {
    const t = first + i * 1800000,
      h = Number(wall(t, home).slice(11, 13)),
      a = Number(wall(t, away).slice(11, 13));
    if (within(h, ...rangeA) && within(a, ...rangeB)) out.push(t);
  }
  return out;
}
