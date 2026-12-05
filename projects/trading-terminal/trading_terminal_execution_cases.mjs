import assert from 'node:assert/strict';
import { fresh, place, advance } from './trading_terminal_exchange.mjs';
import { instruments, bar } from '../stock-market/stock_market_tape.mjs';
import {
  executionSessions,
  executionHorizon,
  runExecution,
} from './trading_terminal_execution.mjs';
export const executionStudy = {
  key: 'execution',
  prefix: 'E',
  slug: 'trading-terminal',
  stem: 'trading_terminal_execution',
  count: 800,
  title: 'Execution shortfall bench',
  subtitle:
    'Compare one immediate ticket with a schedule of smaller tickets against the same arrival close.',
  fields: [
    {
      key: 'symbol',
      label: 'Fictional instrument',
      options: instruments.map((a) => ({
        value: a.symbol,
        label: a.symbol + ' · ' + a.name,
      })),
    },
    {
      key: 'side',
      label: 'Intended trade',
      options: [
        { value: 'buy', label: 'Buy' },
        { value: 'sell', label: 'Sell owned shares' },
      ],
    },
    {
      key: 'session',
      label: 'Replay entry',
      options: Object.entries(executionSessions).map(([value, x]) => ({
        value,
        label: x.label,
      })),
    },
    { key: 'qty', label: 'Target · whole shares', min: 1, max: 2400 },
    { key: 'clips', label: 'Paced tickets', min: 2, max: 6 },
  ],
};
export function* executionCases() {
  let k = 0;
  for (const { symbol } of instruments)
    for (const session of Object.keys(executionSessions))
      for (const side of ['buy', 'sell'])
        for (const qty of [25, 95, 235, 575, 1200])
          for (const clips of [3, 5]) {
            const inputs = { symbol, side, session, qty, clips };
            yield {
              id: 'E-' + String(++k).padStart(4, '0'),
              inputs,
              expected: runExecution(inputs).scores,
            };
          }
}
// Independent witness: send IOC tickets through the desk engine, in two NEW in-memory sessions.
// Compute shortfall directly from executed cash and terminal marked units, not the report's decomposition.
export function checkExecution(c) {
  const i = c.inputs,
    session = executionSessions[i.session],
    { scene, start } = session,
    arrival = BigInt(bar(i.symbol, scene, start).c),
    terminal = BigInt(bar(i.symbol, scene, start + executionHorizon).c),
    target = BigInt(i.qty),
    sign = i.side === 'buy' ? 1n : -1n,
    out = { terminal: Number(terminal) };
  for (const [key, n] of [
    ['block', 1],
    ['paced', i.clips],
  ]) {
    const s = fresh(scene);
    s.t = start;
    s.cash = 1000000000;
    if (i.side === 'sell')
      s.positions[i.symbol] = { qty: i.qty, cost: i.qty * Number(arrival) };
    s.trail = [
      { t: start, equity: s.cash + (i.side === 'sell' ? i.qty * Number(arrival) : 0) },
    ];
    const bank = s.cash;
    let remaining = i.qty;
    for (let j = 0; j < n; j++) {
      const t =
        start +
        (n === 1 ? 0 : Number((BigInt(executionHorizon) * BigInt(j)) / BigInt(n - 1)));
      while (s.t < t) advance(s, 1);
      const qty = Math.ceil(remaining / (n - j));
      remaining -= qty;
      if (qty)
        place(s, { symbol: i.symbol, side: i.side, kind: 'market', qty, limit: null });
    }
    assert.equal(remaining, 0);
    const filled = s.fills.reduce((a, f) => a + BigInt(f.qty), 0n),
      absent = target - filled,
      gross = s.fills.reduce((a, f) => a + BigInt(f.price) * BigInt(f.qty), 0n),
      fees = s.fills.reduce((a, f) => a + BigInt(f.fee), 0n);
    assert.equal(BigInt(bank - s.cash), sign * gross + fees);
    out[key] = Number(sign * (gross + absent * terminal - target * arrival) + fees);
    out[key + 'Filled'] = Number(filled);
    out[key + 'Opportunity'] = Number(sign * absent * (terminal - arrival));
  }
  assert.deepEqual(c.expected, out);
  return c;
}
