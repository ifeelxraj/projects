import test from 'node:test';
import assert from 'node:assert/strict';
import { oneCall, invitation } from '../common-hours/common_hours_delivery.mjs';
import { unpack } from '../date-night/date_night_invite.mjs';
import { decodeCard } from '../shared/between_us_exchange.mjs';
import { appointment } from '../date-night/date_night_calendar.mjs';
test('booking transfers one instant, not the routine, and puts the intended reader’s clock first', () => {
  const p = oneCall(Date.UTC(2030, 0, 7, 23, 45), 45, 'Asia/Kathmandu', 'UTC', 'fixture');
  for (const self of [true, false]) {
    const u = new URL(
      invitation(
        'https://u:p@site.invalid:8443/common-hours/?note=private#hours=secret',
        { ...p, note: 'not mailed', days: 7 },
        self,
      ),
    );
    assert.equal(u.origin, 'https://site.invalid:8443');
    assert.equal(u.username + u.password + u.search, '');
    assert.equal(u.pathname, '/date-night/');
    const token = new URLSearchParams(u.hash.slice(1)).get('date'),
      d = decodeCard(token);
    assert.deepEqual(
      Object.keys(d).sort(),
      ['away', 'home', 'minutes', 'start', 'title', 'type', 'v'].sort(),
    );
    const v = unpack(token, 'recipient');
    assert.equal(v.home, self ? p.home : p.away);
    assert.equal(v.start, p.start);
    assert.equal(v.minutes, 45);
  }
  const ics = appointment(p, 0);
  assert.match(ics, /DTSTART:20300107T234500Z/);
  assert.match(ics, /DTEND:20300108T003000Z/);
  assert.doesNotMatch(ics, /RRULE|Asia\/|DESCRIPTION/);
});
