import { dayNumber } from '../shared/between_us_dates.mjs';
import { bounded } from '../shared/between_us_dom.mjs';
import { records, choice } from '../shared/between_us_records.mjs';

export const flows = ['not logged', 'spotting', 'light', 'medium', 'heavy'];
export const moods = [
  'not logged',
  'soft',
  'energized',
  'low',
  'tender',
  'irritable',
  'steady',
];
export const comforts = [
  'warm drink',
  'quiet company',
  'rest',
  'gentle walk',
  'heating pad',
  'a call',
];
export function careTags(tags = []) {
  if (!Array.isArray(tags) || tags.length > comforts.length)
    throw new Error('Choose a few comfort tags.');
  return [...new Set(tags.map((t) => choice(t, comforts, 'comfort')))];
}
export function entry(v) {
  dayNumber(v.date);
  if (v.start !== undefined && typeof v.start !== 'boolean')
    throw new Error('Invalid start marker.');
  return {
    date: v.date,
    start: v.start === true,
    care: careTags(v.care),
    mood: choice(v.mood ?? 'not logged', moods, 'mood'),
    flow: choice(v.flow, flows, 'flow'),
    note: bounded(v.note, 1600, 'Journal note'),
  };
}
export const diary = (items) =>
  records(items, entry, 1500, 'date').sort((a, b) => a.date.localeCompare(b.date));
export function saveDay(items, value) {
  const e = entry(value);
  return diary([...items.filter((i) => i.date !== e.date), e]);
}

export function starts(items) {
  return items
    .filter((e) => e.start)
    .map((e) => e.date)
    .sort();
}

export function meaningful(e) {
  return (
    e.start ||
    e.flow !== 'not logged' ||
    e.mood !== 'not logged' ||
    e.care.length > 0 ||
    e.note.length > 0
  );
}
export function removeDay(items, date) {
  dayNumber(date);
  return items.filter((e) => e.date !== date);
}
export function checkedSave(items, value) {
  const e = entry(value);
  if (!meaningful(e)) throw new Error('Add a note, observation or comfort before saving.');
  return saveDay(items, e);
}

export function browse(items, { query = '', flow = '', mood = '' } = {}) {
  const q = query.trim().toLocaleLowerCase();
  return items
    .filter(
      (e) =>
        (!flow || e.flow === flow) &&
        (!mood || e.mood === mood) &&
        [e.date, e.note, ...e.care].join(' ').toLocaleLowerCase().includes(q),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}
