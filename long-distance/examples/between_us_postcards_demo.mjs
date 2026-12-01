// Four reproducible two-person handoffs. No accounts, current clock, external requests or local notebooks.
import assert from 'node:assert/strict';
import { charts } from '../lantern-relay/lantern_relay_atlas.mjs';
import {
  table,
  remaining,
  owner,
  flip,
  pass,
  stamp,
  unstamp,
  sky,
} from '../lantern-relay/lantern_relay_table.mjs';
import {
  fromStop,
  mark,
  partner,
  pack as mailWalk,
  unpack as openWalk,
  complete,
} from '../sidewalk-post/sidewalk_post_route.mjs';
import {
  lookup,
  forPartner,
  readSlip,
  possibles,
  score,
  label,
} from '../counterpart-cafe/counterpart_cafe_orders.mjs';
import {
  hours,
  quarter,
  windows,
  pack as mailHours,
  unpack as openHours,
  face,
} from '../common-hours/common_hours_windows.mjs';
import { starts } from '../common-hours/common_hours_offers.mjs';
export function postcardDemo() {
  const [goal, title] = charts[0];
  let turn = table(goal);
  for (let i = 0; i < 2; i++) {
    const mine = remaining(turn).filter((k) => owner(k) === turn.seat);
    assert.ok(mine.length);
    for (const k of mine) turn = flip(turn, k);
    turn = unstamp(stamp(pass(turn)));
  }
  assert.equal(sky(turn.keys), goal);
  let walk = fromStop('pocket-palette');
  for (let walker = 0; walker < 2; walker++) {
    for (let i = 0; i < walk.ids.length; i++) walk = mark(walk, i);
    walk = openWalk(mailWalk(partner(walk)));
  }
  assert.ok(complete(walk));
  const desk = lookup('apricot-arcade-opening-bell'),
    kitchen = readSlip(forPartner(desk));
  const names = (picks) => label(desk.venue.menu, picks);
  const kitchenOrders = new Set(possibles(kitchen).map(names));
  const both = possibles(desk).filter((p) => kitchenOrders.has(names(p)));
  assert.equal(both.length, 1);
  assert.equal(score(desk, both[0]), 'served');
  const remote = openHours(mailHours(hours('UTC', 1, quarter('16:00'), quarter('19:00')))),
    home = hours('Asia/Kathmandu', 1, quarter('22:00'), quarter('23:30')),
    [window] = windows('2030-01-07', 60, home, remote);
  const offer = starts(window, 60).at(-1);
  assert.equal(offer.start, Date.UTC(2030, 0, 7, 16, 45));
  return [
    `Lantern Relay: Moon and Sun finished ${title}.`,
    `Sidewalk Post: both walkers stamped ${walk.ids.length} stops.`,
    `Counterpart Café: ${names(both[0])} fits both slips.`,
    `Common Hours: one 60-minute call at ${face(offer.start, home.zone)} / ${face(offer.start, remote.zone)}.`,
  ];
}
