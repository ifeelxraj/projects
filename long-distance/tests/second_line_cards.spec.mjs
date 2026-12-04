import test from 'node:test';
import assert from 'node:assert/strict';
import {
  available,
  calendar,
  decode,
  matchReply,
  respond,
} from '../second-line/second_line_cards.mjs';
import { schedule, windows } from '../second-line/second_line_plan.mjs';
const p = schedule(
    {
      local: '2030-01-08T19:30',
      home: 'Asia/Kolkata',
      minutes: 15,
      gap: 30,
      channel: 'saved-call',
    },
    'sl-' + '06'.repeat(12),
    0,
  ),
  [a, b] = windows(p);
test('recipient reply is valid only for the same plan ID AND original details; no claim of sender authenticity', () => {
  assert.deepEqual(decode(JSON.stringify(p)), p);
  const r = respond(p, 'backup', a.start);
  assert.equal(matchReply(p, decode(JSON.stringify(r))), 'backup');
  for (const change of [
    { gap: 60 },
    { channel: 'saved-video' },
    { id: 'sl-' + 'af'.repeat(12) },
  ])
    assert.throws(() => matchReply({ ...p, ...change }, r), /exact/);
  assert.throws(() => decode(JSON.stringify({ ...r, secret: 'extra' })));
  assert.throws(() => decode(JSON.stringify({ ...r, plan: { ...p, contact: 'extra' } })));
});
test('check future windows again at reply time; pass remains available after both expire', () => {
  assert.deepEqual(available(p, a.start - 1), ['first', 'backup', 'pass']);
  assert.deepEqual(available(p, a.start), ['backup', 'pass']);
  assert.deepEqual(available(p, b.start), ['pass']);
  assert.throws(() => respond(p, 'first', a.start));
  assert.throws(() => respond(p, 'backup', b.start));
  assert.equal(respond(p, 'pass', b.end).choice, 'pass');
});
test('bounded file reader and calendar do not introduce contacts, reminders or local zone metadata', () => {
  for (const raw of [
    '{',
    'x'.repeat(3073),
    '界'.repeat(1100),
    JSON.stringify({ ...p, format: 'else' }),
    JSON.stringify({ format: 'second-line/reply-1', plan: p, choice: 'custom' }),
  ])
    assert.throws(() => decode(raw));
  const ics = calendar(p, Date.UTC(2029, 0, 1));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2);
  assert.equal(ics.match(/STATUS:TENTATIVE/g).length, 2);
  assert.ok(
    ics.includes('DTSTART:20300108T140000Z') && ics.includes('DTSTART:20300108T144500Z'),
  );
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.doesNotMatch(ics, /ATTENDEE|VALARM|Kolkata|saved-call/);
});
