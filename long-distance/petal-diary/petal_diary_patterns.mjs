import { starts } from './petal_diary_model.mjs';
import { daysApart, shiftDays } from '../shared/between_us_dates.mjs';

export function intervals(entries) {
  const dates = starts(entries);
  return dates
    .slice(1)
    .map((date, i) => ({ from: dates[i], to: date, days: daysApart(dates[i], date) }));
}
export function typical(entries) {
  const recent = intervals(entries)
    .slice(-6)
    .map((i) => i.days)
    .sort((a, b) => a - b);
  if (recent.length < 2) return null;
  const m = recent.length >> 1;
  return recent.length % 2 ? recent[m] : Math.round((recent[m - 1] + recent[m]) / 2);
}

export function estimate(entries, today) {
  const history = entries.filter((e) => e.date <= today),
    n = typical(history);
  if (n === null) return null;
  const last = starts(history).at(-1),
    date = shiftDays(last, n);
  return { date, interval: n, past: date < today };
}

export function monthSummary(entries, month) {
  const days = entries.filter((e) => e.date.slice(0, 7) === month.slice(0, 7));
  return {
    days: days.length,
    flowDays: days.filter((e) => !['not logged', 'spotting'].includes(e.flow)).length,
    notes: days.filter((e) => e.note).length,
    starts: starts(days).length,
  };
}
