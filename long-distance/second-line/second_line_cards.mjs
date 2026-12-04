import { exact, validate, windows } from './second_line_plan.mjs';
import { fold } from '../shared/between_us_ical.mjs';
export const MAX_CARD_BYTES = 3072;
export const choices = ['first', 'backup', 'pass'];
function replyShape(message) {
  if (
    !exact(message, ['format', 'plan', 'choice']) ||
    message.format !== 'second-line/reply-1' ||
    !choices.includes(message.choice)
  )
    throw Error('Not a supported Second Line reply.');
  return { format: message.format, plan: validate(message.plan), choice: message.choice };
}
export function decode(text) {
  if (
    typeof text !== 'string' ||
    text.length > MAX_CARD_BYTES ||
    new TextEncoder().encode(text).length > MAX_CARD_BYTES
  )
    throw Error('Use a plan or reply no larger than 3 KiB.');
  let card;
  try {
    card = JSON.parse(text);
  } catch {
    throw Error('Paste one complete Second Line JSON card.');
  }
  return card?.format === 'second-line/plan-1' ? validate(card) : replyShape(card);
}
export function available(plan, now = Date.now()) {
  if (!Number.isFinite(now)) throw Error('Invalid current time.');
  return [
    ...windows(plan)
      .filter((w) => w.start > now)
      .map((w) => w.slot),
    'pass',
  ];
}
export function respond(plan, choice, now = Date.now()) {
  if (!available(plan, now).includes(choice))
    throw Error('Choose a future window or say neither works.');
  return replyShape({ format: 'second-line/reply-1', plan, choice });
}
export function matchReply(plan, message) {
  const local = validate(plan),
    r = replyShape(message);
  if (JSON.stringify(local) !== JSON.stringify(r.plan))
    throw Error(
      'This reply does not match the exact prepared plan. Reopen the original plan card; do not assume agreement.',
    );
  return r.choice;
}
const utc = (t) =>
  new Date(t)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
export function calendar(plan, now = Date.now()) {
  const p = validate(plan);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Between Us//Second Line//EN',
    'CALSCALE:GREGORIAN',
    ...windows(p).flatMap((w) => [
      'BEGIN:VEVENT',
      `UID:${p.id}-${w.slot}@second-line.invalid`,
      'DTSTAMP:' + utc(now),
      'DTSTART:' + utc(w.start),
      'DTEND:' + utc(w.end),
      `SUMMARY:Second Line - ${w.slot === 'first' ? 'first' : 'backup'} window`,
      'STATUS:TENTATIVE',
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}
