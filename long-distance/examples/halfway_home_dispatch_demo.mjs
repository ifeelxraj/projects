import assert from 'node:assert/strict';
import { lookup } from '../halfway-home/halfway_home_atlas.mjs';
import { bearings, signal, address, cell } from '../halfway-home/halfway_home_signals.mjs';
import { ticket, openTicket } from '../halfway-home/halfway_home_mail.mjs';
// Walk the sample exactly as an asynchronous couple would: every receipt switches maps.
export function firstDispatch() {
  const r = lookup('orchard-01'),
    signals = ['South', 'West', 'South', 'South', 'East', 'North', 'North'];
  let mail = ticket(r, r.start, 0);
  assert.equal(signals.length, r.par);
  for (const [n, direction] of signals.entries()) {
    const { route, pair, seat } = openTicket(mail);
    assert.equal(seat, n % 2);
    const after = signal(route, pair, bearings.indexOf(direction));
    if (n === 0)
      assert.deepEqual([address(cell(after, 0)), address(cell(after, 1))], ['D2', 'C4']);
    if (n < signals.length - 1) assert.notEqual(after, route.goal);
    mail = ticket(route, after, 1 - seat);
  }
  const arrival = openTicket(mail);
  assert.equal(arrival.pair, r.goal);
  return `Halfway Home: ${r.id} delivered both couriers in ${signals.length} signal handoffs.`;
}
