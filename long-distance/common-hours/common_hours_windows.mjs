import { dayNumber, isoDay } from '../shared/between_us_dates.mjs';
import { zone, wall } from '../date-night/date_night_zones.mjs';
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const lengths = [15, 30, 45, 60, 90, 120];
export const TICK = 15 * 60000,
  DAY = 86400000;
export function quarter(text) {
  if (typeof text !== 'string' || !/^([01]\d|2[0-3]):(?:00|15|30|45)$/.test(text))
    throw Error('Use a quarter-hour time such as 18:15.');
  return Number(text.slice(0, 2)) * 4 + Number(text.slice(3)) / 15;
}
export const clock = (q) =>
  String(Math.floor(q / 4)).padStart(2, '0') + ':' + String((q % 4) * 15).padStart(2, '0');
export function hours(z, days, from, to) {
  if (!Number.isInteger(days) || days < 1 || days > 127)
    throw Error('Choose at least one starting weekday for each person.');
  if ([from, to].some((x) => !Number.isInteger(x) || x < 0 || x > 95) || from === to)
    throw Error('Choose different start and end times in quarter hours.');
  return { zone: zone(z), days, from, to };
}
export function pack(h) {
  const v = hours(h.zone, h.days, h.from, h.to);
  return ['h1', v.days, v.from, v.to, v.zone].join('.');
}
export function unpack(code) {
  if (typeof code !== 'string' || code.length > 160)
    throw Error('Not a weekly-hours postcard.');
  const parts = code.split('.');
  if (
    parts.length !== 5 ||
    parts[0] !== 'h1' ||
    parts.slice(1, 4).some((x) => !/^(?:0|[1-9]\d{0,2})$/.test(x))
  )
    throw Error('Not a weekly-hours postcard.');
  return hours(parts[4], +parts[1], +parts[2], +parts[3]);
}
// The weekday belongs to the START of an overnight window. Monday = bit zero.
export function openAt(h, local) {
  const date = local.slice(0, 10),
    q = Number(local.slice(11, 13)) * 4 + Number(local.slice(14, 16)) / 15;
  let day = (dayNumber(date) + 3) % 7;
  if (h.from < h.to) {
    if (q < h.from || q >= h.to) return false;
  } else if (q < h.to) day = (day + 6) % 7;
  else if (q < h.from) return false;
  return Boolean(h.days & (1 << day));
}
export function windows(first, minutes, mine, theirs, notBefore = -Infinity) {
  const day = dayNumber(first);
  if (day < dayNumber('2000-01-01') || day + 6 > dayNumber('2099-12-31'))
    throw Error('Choose a full week in 2000–2099.');
  if (!lengths.includes(minutes)) throw Error('Choose a listed call length.');
  if (!Number.isFinite(notBefore) && notBefore !== -Infinity)
    throw Error('Invalid starting instant.');
  const a = hours(mine.zone, mine.days, mine.from, mine.to),
    b = hours(theirs.zone, theirs.days, theirs.from, theirs.to);
  const after = isoDay(day + 7);
  const segments = [];
  let run = null;
  // Walk *real* instants; skipped local times never appear and a repeated hour appears twice.
  // The +/- day margins include all modern IANA offsets. Every offer must fit in full.
  for (
    let t = Math.max((day - 1) * DAY, Math.ceil(notBefore / TICK) * TICK);
    t < (day + 8) * DAY;
    t += TICK
  ) {
    const home = wall(t, a.zone),
      date = home.slice(0, 10);
    if (date >= first && date < after && openAt(a, home) && openAt(b, wall(t, b.zone))) {
      if (!run) {
        run = { start: t, end: t };
        segments.push(run);
      }
      run.end = t + TICK;
    } else run = null;
  }
  return segments.filter((r) => r.end - r.start >= minutes * 60000);
}
export function face(t, z) {
  const local = wall(t, z),
    offset = Math.round((Date.parse(local + ':00Z') - t) / 60000),
    mag = Math.abs(offset);
  return `${local.replace('T', ' ')} · ${z} (UTC${offset < 0 ? '−' : '+'}${String(Math.floor(mag / 60)).padStart(2, '0')}:${String(mag % 60).padStart(2, '0')})`;
}
