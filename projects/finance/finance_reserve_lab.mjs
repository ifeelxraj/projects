import { validatePlan, projectPlan } from './finance_runway.mjs';
// What constant whole-paise spending cut protects every reserve AND pays the goal at the end?
// The last-month goal is deliberately stronger than touching the goal once and later spending it.
export function reserveDecision(plan, ceiling) {
  const p = validatePlan(plan);
  if (!Number.isSafeInteger(ceiling) || ceiling < 0 || ceiling > p.flex)
    throw RangeError('The monthly cut cap must be between zero and flexible spending.');
  const base = projectPlan({ ...p, cut: 0 }).base;
  let minimum = 0,
    binding = 0;
  for (const r of base.rows.slice(1)) {
    const floor = p.reserve + (r.month === p.months ? p.goal : 0),
      needed = Math.max(0, Math.ceil((floor - r.balance) / r.month));
    if (needed > minimum) {
      minimum = needed;
      binding = r.month;
    }
  }
  const possible = p.opening >= p.reserve && minimum <= ceiling;
  const applied = possible ? minimum : ceiling;
  const rows = base.rows.map((r) => ({
    month: r.month,
    balance: r.balance + r.month * applied,
    required: p.reserve + (r.month === p.months ? p.goal : 0),
  }));
  return {
    state: !possible ? 'cap-short' : minimum === 0 ? 'no-cut' : 'cut-needed',
    minimum: p.opening < p.reserve ? null : minimum,
    binding: p.opening < p.reserve ? 0 : binding,
    applied,
    end: rows.at(-1).balance,
    shortfall: Math.max(0, ...rows.map((r) => r.required - r.balance)),
    rows,
  };
}
