import { choice, identity, records } from '../shared/between_us_records.mjs';
import { bounded } from '../shared/between_us_dom.mjs';
import { zone } from './date_night_zones.mjs';

export function plan(v) {
  const title = bounded(v.title, 80, 'Date name');
  if (!title) throw new Error('Name your date.');
  if (
    !Number.isSafeInteger(v.start) ||
    v.start < Date.UTC(1999, 11, 31) ||
    v.start >= Date.UTC(2100, 0, 2) ||
    v.start % 60000
  )
    throw new Error('Choose a whole-minute date in range.');
  if (!Number.isInteger(v.minutes) || v.minutes < 5 || v.minutes > 360)
    throw new Error('Dates can last 5 to 360 minutes.');
  return {
    id: identity(v.id),
    state: choice(v.state ?? 'planned', ['planned', 'done'], 'date status'),
    title,
    start: v.start,
    minutes: v.minutes,
    home: zone(v.home),
    away: zone(v.away),
    note: bounded(v.note ?? '', 500, 'Date note'),
  };
}
export const plans = (list) => records(list, plan, 250);
export function keep(rows, input) {
  const p = plan(input);
  return plans([...rows.filter((v) => v.id !== p.id), p]);
}

export function agenda(rows, view, now) {
  const keep = rows.filter((p) =>
    view === 'done'
      ? p.state === 'done'
      : view === 'past'
        ? p.state === 'planned' && p.start + p.minutes * 60000 <= now
        : p.state === 'planned' && p.start + p.minutes * 60000 > now,
  );
  return keep.sort((a, b) => (view === 'upcoming' ? a.start - b.start : b.start - a.start));
}
export function conflicts(rows, p) {
  const end = p.start + p.minutes * 60000;
  return rows.filter(
    (v) =>
      v.id !== p.id &&
      v.state === 'planned' &&
      v.start < end &&
      p.start < v.start + v.minutes * 60000,
  );
}
