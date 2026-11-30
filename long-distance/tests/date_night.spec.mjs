import test from 'node:test';
import assert from 'node:assert/strict';
import { deck, optionsFor } from '../date-night/date_night_deck.mjs';
import { draw } from '../date-night/date_night_deck.mjs';
import { zone, wall } from '../date-night/date_night_zones.mjs';
import { instants } from '../date-night/date_night_zones.mjs';
import { moment, paired } from '../date-night/date_night_zones.mjs';
import { plan, plans, keep } from '../date-night/date_night_plans.mjs';
import { agenda, conflicts } from '../date-night/date_night_plans.mjs';
import { pack, unpack } from '../date-night/date_night_invite.mjs';
import { appointment } from '../date-night/date_night_calendar.mjs';
import { suggestions, within } from '../date-night/date_night_overlap.mjs';

test('the date deck has unique, actionable ideas and respects energy and time budget', () => {
  assert.equal(new Set(deck.map((i) => i.id)).size, deck.length);
  assert.ok(deck.every((i) => i.steps.length >= 3 && i.kit));
  const v = optionsFor({ energy: 'quiet', budget: 15 });
  assert.ok(v.length >= 2);
  assert.ok(v.every((i) => i.minutes <= 15 && i.energy === 'quiet'));
  assert.deepEqual(optionsFor({ budget: 2 }), []);
});
test('draws cycle through matching recipes before repeating and avoid immediate repeats', () => {
  let seen = [],
    got = [];
  const pool = deck.slice(0, 3);
  for (let i = 0; i < 4; i++) {
    const d = draw(pool, seen, () => 0);
    got.push(d.item.id);
    seen = d.seen;
  }
  assert.equal(new Set(got.slice(0, 3)).size, 3);
  assert.notEqual(got[2], got[3]);
  assert.equal(draw([], []), null);
});
test('the same instant has correct fractional offsets and may land on a different civil day', () => {
  const t = Date.parse('2026-11-01T20:00Z');
  assert.equal(wall(t, 'Asia/Kolkata'), '2026-11-02T01:30');
  assert.equal(wall(t, 'Asia/Kathmandu'), '2026-11-02T01:45');
  assert.throws(() => zone('Mars/Olympus'));
});
test('local scheduling rejects nonexistent times and enumerates a repeated fall-back hour', () => {
  assert.deepEqual(instants('2026-03-08T02:30', 'America/New_York'), []);
  assert.deepEqual(
    instants('2026-11-01T01:30', 'America/New_York').map((t) => new Date(t).toISOString()),
    ['2026-11-01T05:30:00.000Z', '2026-11-01T06:30:00.000Z'],
  );
  assert.throws(() => instants('2026-02-30T12:00', 'UTC'));
});
test('choosing the second repeated hour changes the instant by one hour, not partner intent', () => {
  const t = '2026-11-01T01:30',
    z = 'America/New_York';
  assert.equal(moment(t, z, 'later') - moment(t, z), 3600000);
  assert.equal(
    paired(Date.parse('2026-11-01T20:00Z'), 'UTC', 'Asia/Kolkata').dayDifference,
    1,
  );
});
const draft = {
  id: 'd',
  title: 'Tea for two',
  start: Date.UTC(2026, 10, 30, 12),
  minutes: 30,
  home: 'UTC',
  away: 'Asia/Kolkata',
};
test('date plans retain an absolute minute, both named zones and a bounded duration', () => {
  assert.equal(plan(draft).start, draft.start);
  assert.throws(() => plan({ ...draft, minutes: 0 }));
  assert.throws(() => plan({ ...draft, start: draft.start + 1 }));
  assert.equal(keep(keep([], draft), { ...draft, title: 'A call' }).length, 1);
});
test('adjacent dates need not conflict; live dates remain upcoming until their end', () => {
  const r = plans([draft, { ...draft, id: 'b', start: draft.start + 1800000 }]);
  assert.equal(agenda(r, 'upcoming', draft.start + 60000).length, 2);
  assert.equal(conflicts(r, r[0]).length, 0);
  assert.equal(conflicts(r, { ...r[0], minutes: 31 })[0].id, 'b');
});
test('partner invitations swap local perspectives but keep one instant and exclude private notes', () => {
  const p = plan({ ...draft, note: 'private', state: 'done' }),
    r = unpack(pack(p), 'recipient');
  assert.equal(r.start, p.start);
  assert.equal(r.home, p.away);
  assert.equal(r.note, '');
  assert.equal(r.state, 'planned');
});
test('timed calendar exports end after the real elapsed duration and do not leak date notes', () => {
  const ics = appointment(plan({ ...draft, note: 'private' }), 0);
  assert.match(ics, /DTSTART:20261130T120000Z/);
  assert.match(ics, /DTEND:20261130T123000Z/);
  assert.ok(!ics.includes('private'));
});
test('overlap finder handles overnight windows, fractional offsets and no availability', () => {
  assert.ok(within(1, 22, 3));
  assert.ok(!within(3, 22, 3));
  const t = Date.UTC(2026, 10, 30, 6, 10),
    s = suggestions(t, 'UTC', 'Asia/Kolkata', [7, 8], [12, 13]);
  assert.equal(s[0], Date.UTC(2026, 10, 30, 7));
  assert.deepEqual(suggestions(t, 'UTC', 'UTC', [0, 1], [7, 8]), []);
});
