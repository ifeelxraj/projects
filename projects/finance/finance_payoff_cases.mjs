import assert from 'node:assert/strict';
import { payoff } from './finance_payoff.mjs';
// Synthetic starting principals/minima in INR, nominal APRs in basis points.
const plans = {
  workshop: [
    'Workshop tools',
    [
      [180000, 1890, 4900],
      [53000, 920, 2200],
    ],
  ],
  move: [
    'Moving costs',
    [
      [98000, 1625, 3500],
      [320000, 1070, 6100],
    ],
  ],
  study: [
    'Study desk',
    [
      [265000, 1310, 5600],
      [85000, 740, 2100],
    ],
  ],
  repair: [
    'Home repairs',
    [
      [146000, 1795, 3500],
      [47000, 1110, 1550],
    ],
  ],
  care: [
    'Care equipment',
    [
      [350000, 1460, 7700],
      [115000, 985, 2600],
    ],
  ],
};
export const payoffStudy = {
  key: 'payoff',
  prefix: 'D',
  slug: 'finance',
  stem: 'finance_payoff',
  count: 840,
  title: 'Debt payoff bench',
  subtitle: 'Follow every paisa from monthly interest to the final payment.',
  fields: [
    {
      key: 'profile',
      label: 'Fictional loan pair',
      options: Object.entries(plans).map(([value, [label]]) => ({ value, label })),
    },
    { key: 'extra', label: 'Extra each month · INR', min: 0, max: 30000 },
    { key: 'windfall', label: 'One-off payment · INR', min: 0, max: 250000 },
    { key: 'month', label: 'One-off month', min: 1, max: 120 },
  ],
};
export function loanPair(profile) {
  if (typeof profile !== 'string' || !Object.hasOwn(plans, profile))
    throw RangeError('Unknown loan pair.');
  return plans[profile][1].map(([p, apr, m]) => ({
    balance: p * 100,
    apr,
    minimum: m * 100,
  }));
}
export function runPayoff(i) {
  const loans = loanPair(i.profile),
    p = { extra: i.extra * 100, windfall: i.windfall * 100, month: i.month },
    rate = payoff(loans, p, 'rate'),
    balance = payoff(loans, p, 'balance');
  return {
    loans,
    rate,
    balance,
    scores: {
      rateInterest: rate.interest,
      balanceInterest: balance.interest,
      rateMonths: rate.months,
      balanceMonths: balance.months,
      rateFirst: rate.firstClosed,
      balanceFirst: balance.firstClosed,
    },
  };
}
export function* payoffCases() {
  let k = 0;
  for (const profile of Object.keys(plans))
    for (const extra of [0, 500, 1200, 2200, 3500, 6000, 10000])
      for (const month of [1, 5, 12, 18])
        for (const windfall of [2500, 7500, 12000, 25000, 45000, 75000]) {
          const inputs = { profile, extra, windfall, month };
          yield {
            id: 'D-' + String(++k).padStart(4, '0'),
            inputs,
            expected: runPayoff(inputs).scores,
          };
        }
}
// Independent BigInt cash ledger: allocate a bounded surplus to the chosen loan and the residual to its peer.
export function checkPayoff(c) {
  const v = c.inputs,
    l = loanPair(v.profile),
    e = {};
  for (const rule of ['rate', 'balance']) {
    let p = l.map((x) => BigInt(x.balance)),
      bill = 0n,
      spent = 0n,
      first = null,
      m = 0;
    for (; m < 360 && (p[0] || p[1]); ) {
      m++;
      const out = p.map((n, i) => {
        const raw = n * BigInt(l[i].apr),
          charge = raw / 120000n + BigInt(raw % 120000n >= 60000n);
        bill += charge;
        return n + charge;
      });
      let left = BigInt(
        l[0].minimum + l[1].minimum + 100 * (v.extra + (m === v.month ? v.windfall : 0)),
      );
      p = out.map((due, i) => {
        const floor = BigInt(l[i].minimum),
          cash = due < floor ? due : floor;
        left -= cash;
        spent += cash;
        return due - cash;
      });
      const a = rule === 'rate' ? Number(l[1].apr > l[0].apr) : Number(p[1] < p[0]);
      for (const n of [a, 1 - a]) {
        const paid = left < p[n] ? left : p[n];
        p[n] -= paid;
        left -= paid;
        spent += paid;
      }
      if (first === null && (!p[0] || !p[1])) first = m;
    }
    assert.equal(p[0] + p[1], 0n);
    assert.equal(spent, BigInt(l[0].balance + l[1].balance) + bill);
    e[rule + 'Interest'] = Number(bill);
    e[rule + 'Months'] = m;
    e[rule + 'First'] = first;
  }
  assert.deepEqual(c.expected, e);
  return c;
}
