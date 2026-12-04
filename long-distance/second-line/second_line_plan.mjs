// An appointment card, not an identity token. Deliberately no names, contacts,
// text messages, local time zones, credentials or editable free-form notes.
import { dayNumber, isoDay } from '../shared/between_us_dates.mjs';
import { instants, wall, zone } from '../date-night/date_night_zones.mjs';
import { face } from '../common-hours/common_hours_windows.mjs';
export const MINUTE = 60000;
const FIRST = Date.UTC(2000, 0, 1),
  END = Date.UTC(2100, 0, 1);
export const lengths = [5, 10, 15, 20, 30];
export const gaps = [10, 20, 30, 60, 120];
export const channels = new Map([
  ['saved-call', 'Previously saved phone contact'],
  ['saved-video', 'Previously agreed video contact'],
  ['offline-plan', 'Previously agreed offline plan'],
]);
const shape = ['format', 'id', 'start', 'minutes', 'gap', 'channel'];
export function exact(obj, keys) {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    !Array.isArray(obj) &&
    Object.keys(obj).length === keys.length &&
    keys.every((k) => Object.hasOwn(obj, k))
  );
}
export function validate(card) {
  if (
    !exact(card, shape) ||
    card.format !== 'second-line/plan-1' ||
    typeof card.id !== 'string' ||
    !/^sl-[0-9a-f]{24}$/.test(card.id)
  )
    throw Error('Not a supported Second Line plan.');
  const { id, start, minutes, gap, channel } = card;
  if (
    !Number.isSafeInteger(start) ||
    start % MINUTE ||
    start < FIRST ||
    !lengths.includes(minutes) ||
    !gaps.includes(gap) ||
    !channels.has(channel) ||
    start + (2 * minutes + gap) * MINUTE > END
  )
    throw Error('Invalid time, duration, retry gap or route.');
  return { format: card.format, id, start, minutes, gap, channel };
}
export function idFor(crypto = globalThis.crypto) {
  return (
    'sl-' +
    [...crypto.getRandomValues(new Uint8Array(12))]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}
// Advance the civil date, not 24 elapsed hours across a clock change.
export function nextEvening(now, tz) {
  const today = wall(now, zone(tz)).slice(0, 10);
  return isoDay(dayNumber(today) + 1) + 'T19:30';
}
export function occurrences(local, tz) {
  return instants(local, zone(tz)).map((start) => ({ start, label: face(start, tz) }));
}
export function schedule(
  { local, home, occurrence, minutes, gap, channel },
  id,
  now = Date.now(),
) {
  const all = occurrences(local, home);
  if (!all.length) throw Error('The clock skips that local time. Choose another.');
  if (all.length > 1 && !all.some((o) => o.start === occurrence))
    throw Error('That local time occurs twice. Choose its UTC offset.');
  const start = all.length === 1 ? all[0].start : occurrence;
  if (!Number.isFinite(now) || start <= now) throw Error('Choose a future first window.');
  return validate({ format: 'second-line/plan-1', id, start, minutes, gap, channel });
}
export function windows(card) {
  const p = validate(card),
    duration = p.minutes * MINUTE,
    second = p.start + duration + p.gap * MINUTE;
  return [
    { slot: 'first', start: p.start, end: p.start + duration },
    { slot: 'backup', start: second, end: second + duration },
  ];
}
export function clocks(card, home, away) {
  const zones = [home, away];
  zones.forEach(zone); // Validate without relabeling a chosen IANA alias on the call sheet.
  return windows(card).map((w) => ({
    ...w,
    clocks: zones.map((z) => ({
      zone: z,
      from: face(w.start, z),
      to: face(w.end, z),
      day: wall(w.start, z).slice(0, 10),
    })),
  }));
}
