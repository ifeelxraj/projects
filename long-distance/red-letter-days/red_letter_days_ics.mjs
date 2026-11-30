import { dayNumber } from '../shared/between_us_dates.mjs';
import { icalText, fold } from '../shared/between_us_ical.mjs';

export function calendarFile(items, stamp = new Date()) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Between Us//Red Letter Days//EN',
    'CALSCALE:GREGORIAN',
  ];
  const time = stamp
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
  for (const { event: e, date } of items) {
    dayNumber(date);
    const d = date.replaceAll('-', '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}-${d}@between-us.invalid`,
      'DTSTAMP:' + time,
      'DTSTART;VALUE=DATE:' + d,
      'SUMMARY:' + icalText(e.title),
      'END:VEVENT',
    );
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
