import test from 'node:test';
import assert from 'node:assert/strict';
import { START } from '../stock-market/stock_market_tape.mjs';
import { ladderTicket, ladderTrial } from './trading_terminal_ladder_lab.mjs';
test('symmetric cash and inventory reservations for a limit remainder; an IOC remainder is never reserved', () => {
  for (const side of ['buy', 'sell']) {
    for (const [r, state, levels] of [
      ['touch', 'Filled', 1],
      ['walk', 'Filled', 3],
      ['sweep', 'IOC cancelled', 5],
      ['rest', 'Working', 0],
      ['partial', 'Partial', 2],
    ]) {
      const o = ladderTicket('MORI', 'rotation', START, side, r),
        a = ladderTrial('rotation', START, o);
      assert.equal(a.state, state);
      assert.equal(a.levels, levels);
      assert.equal(
        a.locked,
        side === 'buy' && o.kind === 'limit' ? a.remaining * (o.limit + 10) : 0,
      );
      assert.equal(a.sharesHeld, side === 'sell' && o.kind === 'limit' ? a.remaining : 0);
    }
  }
});
