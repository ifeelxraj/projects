import { daysApart } from '../shared/between_us_dates.mjs';

export function inYear(e, year) {
  const original = Number(e.date.slice(0, 4));
  if (year < original || year > 9999 || (e.repeat !== 'yearly' && year !== original))
    return null;
  const prefix = String(year).padStart(4, '0');
  let md = e.date.slice(5);
  if (md === '02-29' && !(year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)))
    md = e.leap === 'mar01' ? '03-01' : '02-28';
  return prefix + '-' + md;
}
export function nextDate(e, today) {
  if (e.repeat !== 'yearly') return e.date < today ? null : e.date;
  const y = Math.max(Number(today.slice(0, 4)), Number(e.date.slice(0, 4)));
  const d = inYear(e, y);
  return d >= today ? d : inYear(e, y + 1);
}

export function upcoming(rows, today) {
  return rows
    .map((e) => {
      const date = nextDate(e, today);
      return date
        ? {
            event: e,
            date,
            days: daysApart(today, date),
            years: Number(date.slice(0, 4)) - Number(e.date.slice(0, 4)),
          }
        : null;
    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        a.days - b.days ||
        a.event.title.localeCompare(b.event.title) ||
        a.event.id.localeCompare(b.event.id),
    );
}
export function countdown(days) {
  return days === 0 ? 'Today ♥' : days === 1 ? 'Tomorrow' : `In ${days} days`;
}

export function monthEvents(rows, month) {
  const out = new Map(),
    year = Number(month.slice(0, 4)),
    prefix = month.slice(0, 7);
  for (const e of rows) {
    const d = inYear(e, year);
    if (d?.startsWith(prefix)) {
      if (!out.has(d)) out.set(d, []);
      out.get(d).push(e);
    }
  }
  return out;
}
