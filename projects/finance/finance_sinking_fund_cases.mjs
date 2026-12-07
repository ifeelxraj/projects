import assert from 'node:assert/strict';
import { goals, pauses, runSinking } from './finance_sinking_fund.mjs';
export const deskStudy = {
  key: 'sinking',
  slug: 'finance',
  stem: 'finance_sinking_fund',
  prefix: 'G',
  count: 2496,
  title: 'Goal funding',
  subtitle:
    'Find the minimum whole-paisa installment for a rising cost and prove why a smaller one fails.',
  fields: [
    {
      key: 'goal',
      label: 'Fictional goal',
      options: Object.entries(goals).map(([value, g]) => ({ value, label: g.label })),
    },
    { key: 'months', label: 'Term · months', min: 3, max: 72 },
    { key: 'rate', label: 'Monthly yield · basis points', min: 0, max: 100 },
    {
      key: 'pause',
      label: 'Deposit holiday',
      options: Object.entries(pauses).map(([value, label]) => ({ value, label })),
    },
  ],
  run: runSinking,
  make: cases,
  check: checkSinking,
};
function* cases() {
  let k = 0;
  for (const goal of Object.keys(goals))
    for (const months of [6, 9, 12, 15, 18, 21, 24, 27, 30, 36, 42, 48, 60])
      for (const rate of [0, 5, 10, 20, 30, 40, 55, 70])
        for (const pause of Object.keys(pauses)) {
          const inputs = { goal, months, rate, pause };
          yield {
            id: 'G-' + String(++k).padStart(4, '0'),
            inputs,
            expected: runSinking(inputs).scores,
          };
        }
}
// Reverse the recurrence: the least opening cash that grows to an integer threshold T is ceil(10000*T/(10000+rate)).
export function checkSinking(c) {
  const i = c.inputs,
    g = goals[i.goal],
    B = BigInt,
    cap = B(g.opening) * 100n,
    base = B(g.price) * 100n,
    m = i.months,
    d = 10000n,
    r = B(i.rate),
    p = B(c.expected.required);
  assert.ok(p >= 0n);
  const ceil = (a, b) => (a + b - 1n) / b,
    schedule = Array.from(
      { length: m },
      (_, j) =>
        !(
          (i.pause === 'first' && j === 0) ||
          (i.pause === 'middle' && j === Math.floor((m - 1) / 2)) ||
          (i.pause === 'last' && j === m - 1)
        ),
    );
  let goal = base;
  for (let j = 0; j < m; j++) goal = ceil(goal * (d + B(g.drift)), d);
  function threshold(payment) {
    let need = goal;
    for (const ok of [...schedule].reverse()) {
      if (ok) need -= payment;
      need = need <= 0n ? 0n : ceil(need * d, d + r);
    }
    return need;
  }
  assert.ok(threshold(p) <= cap);
  if (p > 0n) assert.ok(threshold(p - 1n) > cap);
  const sim = (payment) =>
      schedule.reduce((a, ok) => (a * (d + r)) / d + (ok ? payment : 0n), cap),
    naive = ceil(base - cap, B(m)),
    end = sim(p),
    paid = p * B(schedule.filter(Boolean).length);
  assert.deepEqual(c.expected, {
    required: Number(p),
    target: Number(goal),
    end: Number(end),
    shortOne: p === 0n ? null : Number(goal - sim(p - 1n)),
    naive: Number(naive),
    naiveEnd: Number(sim(naive)),
    paid: Number(paid),
    interest: Number(end - cap - paid),
  });
  return c;
}
