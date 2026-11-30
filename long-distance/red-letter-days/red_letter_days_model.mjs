import { dayNumber } from '../shared/between_us_dates.mjs';
import { bounded } from '../shared/between_us_dom.mjs';
import { identity, records, choice } from '../shared/between_us_records.mjs';

export const kinds = ['anniversary', 'reunion', 'first', 'little ritual'];
export function event(v) {
  dayNumber(v.date);
  const title = bounded(v.title, 80, 'Milestone title');
  if (!title) throw new Error('Name this milestone.');
  return {
    id: identity(v.id),
    repeat: choice(v.repeat ?? 'once', ['once', 'yearly'], 'repeat rule'),
    leap: choice(v.leap ?? 'feb28', ['feb28', 'mar01'], 'leap-day policy'),
    date: v.date,
    title,
    kind: choice(v.kind ?? 'anniversary', kinds, 'milestone type'),
    note: bounded(v.note ?? '', 1000, 'Milestone note'),
  };
}
export const milestones = (rows) => records(rows, event, 500);
export function keep(rows, input) {
  const e = event(input);
  return milestones([...rows.filter((r) => r.id !== e.id), e]);
}

export function story(rows, { query = '', kind = '' } = {}) {
  const needle = query.trim().toLocaleLowerCase();
  return rows
    .filter(
      (e) =>
        (!kind || e.kind === kind) &&
        [e.title, e.note, e.date].join(' ').toLocaleLowerCase().includes(needle),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}
export function forget(rows, id) {
  identity(id);
  return rows.filter((e) => e.id !== id);
}
