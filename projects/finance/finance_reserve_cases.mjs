import assert from 'node:assert/strict';
import { reserveDecision } from './finance_reserve_lab.mjs';
// Opening, income, fixed costs, variable costs, reserve and goal in rupees. All households are invented.
export const households = [
  ['Apprentice', 76000, 42000, 24750, 15500, 50000, 95000],
  ['Two earners', 265000, 116000, 68500, 32000, 210000, 280000],
  ['Studio renter', 153000, 87000, 57200, 28000, 105000, 185000],
  ['Care household', 205000, 72500, 45800, 31000, 165000, 95000],
];
export function* reserveCases() {
  let i = 0;
  for (const [label, o, inc, e, f, r, g] of households)
    for (const months of [12, 24])
      for (const capPct of [10, 25, 40, 65, 100])
        for (let period = 1; period <= 12; period++)
          for (const shockPct of [
            5, 15, 25, 40, 55, 70, 85, 100, 120, 145, 175, 210, 250,
          ]) {
            const plan = {
                opening: o * 100,
                income: inc * 100,
                essential: e * 100,
                flex: f * 100,
                cut: 0,
                reserve: r * 100,
                goal: g * 100,
                oneOff: inc * shockPct,
                oneOffMonth: period * (months / 12),
                months,
              },
              cap = f * capPct;
            const x = reserveDecision(plan, cap),
              { state, minimum, binding, applied, end, shortfall } = x;
            yield {
              id: 'F-' + String(++i).padStart(4, '0'),
              label,
              plan,
              cap,
              expected: { state, minimum, binding, applied, end, shortfall },
            };
          }
}
// Independent witness: a recurrent BigInt ledger under the proposed cut and one paisa below it.
export function checkReserve(c) {
  const p = c.plan;
  function run(cut) {
    let balance = BigInt(p.opening),
      missing = BigInt(p.reserve) - balance;
    const delta = BigInt(p.income - p.essential - p.flex) + BigInt(cut);
    let first = null;
    for (let m = 1; m <= p.months; m++) {
      balance += delta;
      if (m === p.oneOffMonth) balance -= BigInt(p.oneOff);
      const deficit = BigInt(p.reserve + (m === p.months ? p.goal : 0)) - balance;
      if (deficit > 0n && first === null) first = m;
      if (deficit > missing) missing = deficit;
    }
    return { end: Number(balance), gap: Number(missing > 0n ? missing : 0n), first };
  }
  const z = c.expected;
  assert.ok(Number.isSafeInteger(z.minimum) && z.minimum >= 0);
  assert.equal(run(z.minimum).gap, 0);
  if (z.minimum) {
    assert.ok(run(z.minimum - 1).gap > 0);
    assert.equal(run(z.minimum - 1).first, z.binding);
  } else assert.equal(z.binding, 0);
  const status = run(c.cap).gap ? 'cap-short' : run(0).gap ? 'cut-needed' : 'no-cut';
  assert.equal(z.state, status);
  assert.equal(z.applied, Math.min(c.cap, z.minimum));
  assert.deepEqual([z.end, z.shortfall], [run(z.applied).end, run(z.applied).gap]);
  return c;
}
