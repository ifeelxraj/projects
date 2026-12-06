import assert from 'node:assert/strict';
import { instruments, bar, scenarios, START } from '../stock-market/stock_market_tape.mjs';
import { fundCapital, fundWindow, runUnitReturn } from './demo_account_unit_return.mjs';
export const deskStudy = {
  key: 'unitreturn',
  slug: 'free-demo-account',
  prefix: 'U',
  stem: 'demo_account_unit_return',
  count: 1320,
  title: 'Cash-flow-adjusted return',
  subtitle:
    'Distinguish investment gain from deposits or withdrawals in a whole-share demo fund.',
  fields: [
    {
      key: 'symbol',
      label: 'Fund holding',
      options: instruments.map((a) => ({ value: a.symbol, label: a.name })),
    },
    {
      key: 'scene',
      label: 'Replay',
      options: Object.entries(scenarios).map(([value, label]) => ({ value, label })),
    },
    { key: 'flow', label: 'Cash flow · signed INR', min: -50000, max: 100000 },
    { key: 'at', label: 'Flow at minute offset', min: 1, max: 59 },
  ],
  run: runUnitReturn,
  make: cases,
  check: checkUnitReturn,
};
function* cases() {
  let n = 0;
  for (const { symbol } of instruments)
    for (const scene of Object.keys(scenarios))
      for (const at of [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])
        for (const flow of [-30000, -10000, 5000, 18000, 40000]) {
          const inputs = { symbol, scene, flow, at };
          yield {
            id: 'U-' + String(++n).padStart(4, '0'),
            inputs,
            expected: runUnitReturn(inputs).scores,
          };
        }
}
// Three prices suffice to recheck the full trace. Trade only the delta affordable from cash at the flow;
// chain two exact sub-period GAINS independently of the model's start/end valuation ratios.
export function checkUnitReturn(c) {
  const i = c.inputs,
    cap = BigInt(fundCapital),
    flow = BigInt(i.flow) * 100n,
    px = [0, i.at, fundWindow].map((k) => BigInt(bar(i.symbol, i.scene, START + k).c)),
    q = cap / px[0],
    available = (cap % px[0]) + flow,
    delta = available >= 0n ? available / px[1] : -((-available + px[1] - 1n) / px[1]),
    q2 = q + delta,
    cash = available - delta * px[1],
    g1 = q * (px[1] - px[0]),
    g2 = q2 * (px[2] - px[1]),
    pre = cap + g1,
    post = pre + flow,
    pnl = g1 + g2,
    end = q2 * px[2] + cash;
  assert.ok(cash >= 0n && cash < px[1]);
  assert.equal(end, cap + flow + pnl);
  function ratio(n, d) {
    const sign = n < 0n ? -1n : 1n,
      v = n * sign * 10000n;
    return Number(sign * (v / d + BigInt((v % d) * 2n >= d)));
  }
  const n = BigInt(fundWindow);
  assert.deepEqual(c.expected, {
    end: Number(end),
    pnl: Number(pnl),
    naive: ratio(pnl + flow, cap),
    twr: ratio(g1 * post + g2 * cap + g1 * g2, cap * post),
    dietz: ratio(n * pnl, n * cap + flow * (n - BigInt(i.at))),
    preFlow: Number(pre),
    postFlow: Number(post),
    endShares: Number(q2),
  });
  return c;
}
