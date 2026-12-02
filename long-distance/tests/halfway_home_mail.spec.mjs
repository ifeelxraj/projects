import test from 'node:test';
import assert from 'node:assert/strict';
import { routes } from '../halfway-home/halfway_home_atlas.mjs';
import { ticket, openTicket } from '../halfway-home/halfway_home_mail.mjs';
import { signal } from '../halfway-home/halfway_home_signals.mjs';
test('every published route can mail its start, a legal next move and its arrival to either seat', () => {
  for (const route of routes)
    for (const pair of [route.start, signal(route, route.start, 0), route.goal])
      for (const seat of [0, 1])
        assert.deepEqual(openTicket(ticket(route, pair, seat)), { route, pair, seat });
});
test('invalid versions, unreachable couriers, foreign maps and extra content are not accepted', () => {
  const r = routes[0],
    code = ticket(r, r.start, 0),
    wall = Array.from({ length: 16 }, (_, i) => i).find((i) => r.walls[0] & (1 << i));
  assert.throws(() => ticket(r, r.start, 'Amber'));
  assert.throws(() => ticket(r, wall * 16, 0));
  for (const bad of [
    code + '\n',
    code.replace('hh1', 'hh2'),
    code.replace(r.id, 'pretend-01'),
    `hh1.${r.id}.${(wall * 16).toString(16).padStart(2, '0')}.a`,
    code + '.extra',
  ])
    assert.throws(() => openTicket(bad));
});
