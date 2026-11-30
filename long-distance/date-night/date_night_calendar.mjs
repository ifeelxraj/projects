import { icalText, fold } from '../shared/between_us_ical.mjs';

const utc = (t) =>
  new Date(t)
    .toISOString()
    .replaceAll('-', '')
    .replaceAll(':', '')
    .replace(/\.\d{3}Z$/, 'Z');
export function appointment(p, now = Date.now()) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Between Us//Date Night//EN',
    'BEGIN:VEVENT',
    `UID:${p.id}@date-night.invalid`,
    'DTSTAMP:' + utc(now),
    'DTSTART:' + utc(p.start),
    'DTEND:' + utc(p.start + p.minutes * 60000),
    'SUMMARY:' + icalText(p.title),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}
