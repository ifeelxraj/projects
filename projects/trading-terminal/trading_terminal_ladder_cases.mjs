import assert from 'node:assert/strict';
import { instruments, scenarios, START, book } from '../stock-market/stock_market_tape.mjs';
import { ladderTicket, ladderTrial, trainingCash } from './trading_terminal_ladder_lab.mjs';
export function* ladderCases() {
  let i = 0;
  for (const { symbol } of instruments)
    for (const scene of Object.keys(scenarios))
      for (let k = 0; k < 26; k++)
        for (const side of ['buy', 'sell'])
          for (const recipe of ['touch', 'walk', 'sweep', 'rest', 'partial']) {
            const t = START + 11 * k,
              ticket = ladderTicket(symbol, scene, t, side, recipe);
            yield {
              id: 'T-' + String(++i).padStart(4, '0'),
              scene,
              t,
              recipe,
              ticket,
              expected: ladderTrial(scene, t, ticket),
            };
          }
}
// Compute cumulative legal depth first. Then attribute each matched share using differences in capped cumulative size.
export function checkLadder(c) {
  const { scene, t, ticket: o } = c,
    buy = o.side === 'buy',
    ls = book(o.symbol, scene, t)[buy ? 'asks' : 'bids'].filter(
      (l) => o.limit === null || (buy ? l.price <= o.limit : l.price >= o.limit),
    );
  let cumulative = 0,
    gross = 0n,
    levels = 0;
  for (const l of ls) {
    const n = Math.min(o.qty, cumulative + l.qty) - Math.min(o.qty, cumulative);
    cumulative += l.qty;
    if (n) {
      gross += BigInt(n) * BigInt(l.price);
      levels++;
    }
  }
  const filled = Math.min(o.qty, cumulative),
    remaining = o.qty - filled,
    fees = 10 * filled,
    day = o.kind === 'limit',
    state = !remaining ? 'Filled' : !day ? 'IOC cancelled' : filled ? 'Partial' : 'Working';
  assert.deepEqual(c.expected, {
    state,
    filled,
    remaining,
    gross: Number(gross),
    fees,
    levels,
    cash: trainingCash + Number(buy ? -gross : gross) - fees,
    locked: buy && day ? remaining * (o.limit + 10) : 0,
    sharesHeld: !buy && day ? remaining : 0,
  });
  return c;
}
