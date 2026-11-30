import { dayNumber } from '../shared/between_us_dates.mjs';

export function zone(input) {
  if (typeof input !== 'string' || input.length > 80)
    throw new Error('Choose a valid IANA time zone.');
  try {
    return new Intl.DateTimeFormat('en', { timeZone: input }).resolvedOptions().timeZone;
  } catch {
    throw new Error('Choose a valid IANA time zone.');
  }
}
const formats = new Map();
function formatter(z) {
  let f = formats.get(z);
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', {
      timeZone: z,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    if (formats.size >= 48) formats.clear();
    formats.set(z, f);
  }
  return f;
}
export function wall(instant, z) {
  const f = formatter(z),
    p = Object.fromEntries(f.formatToParts(instant).map((i) => [i.type, i.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export function localZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function instants(text, z) {
  zone(z);
  if (
    typeof text !== 'string' ||
    !/^20\d\d-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(text)
  )
    throw new Error('Choose a time between the years 2000 and 2099.');
  dayNumber(text.slice(0, 10));
  const anchor = Date.parse(text + ':00Z'),
    offsets = new Set();
  for (const h of [-36, -12, 0, 12, 36]) {
    const t = anchor + h * 3600000;
    offsets.add(Date.parse(wall(t, z) + ':00Z') - t);
  }
  return [...offsets]
    .map((o) => anchor - o)
    .filter((t) => wall(t, z) === text)
    .sort((a, b) => a - b);
}

export function moment(text, z, which = 'earlier') {
  const candidates = instants(text, z);
  if (!candidates.length)
    throw new Error('That local time is skipped by a clock change. Pick another.');
  if (!['earlier', 'later'].includes(which)) throw new Error('Choose an occurrence.');
  return which === 'later' ? candidates.at(-1) : candidates[0];
}
export function paired(t, home, away) {
  return {
    home: wall(t, home),
    away: wall(t, away),
    dayDifference:
      dayNumber(wall(t, away).slice(0, 10)) - dayNumber(wall(t, home).slice(0, 10)),
  };
}
