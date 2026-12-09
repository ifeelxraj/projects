/** Exact small-queue reference: explore all reachable subsets by trying every possible next task. */
import { focusPlan } from '../public/jarvis-planner.mjs';
import { material } from './jarvis-focus-cases.mjs';

const weight = (priority) => ({ low: 1, normal: 3, high: 5 })[priority];
function lex(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}
export function exhaustive(tasks, minutes, start) {
  const active = tasks.filter((t) => !t.done);
  if (active.length > 8) throw new Error('The teaching oracle supports at most eight open items.');
  const seen = new Set();
  let score = -1,
    count = -1,
    used = 0,
    ids = [],
    optima = 0;
  // If two orders reach the same subset, their elapsed time and available next choices are identical.
  function visit(mask, t, p) {
    if (seen.has(mask)) return;
    seen.add(mask);
    const set = active.filter((_, i) => mask & (1 << i));
    const better =
      p > score || (p === score && (set.length > count || (set.length === count && t < used)));
    if (better || (p === score && set.length === count && t === used)) {
      const order = set
        .slice()
        .sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity) || a.id - b.id)
        .map((a) => a.id);
      if (better) {
        score = p;
        count = set.length;
        used = t;
        ids = order;
        optima = 1;
      } else {
        optima++;
        if (lex(order, ids) < 0) ids = order;
      }
    }
    for (let i = 0; i < active.length; i++) {
      const a = active[i],
        n = t + a.minutes;
      if (mask & (1 << i) || n > minutes || (a.due !== null && start + n * 60000 > a.due)) continue;
      visit(mask | (1 << i), n, p + weight(a.priority));
    }
  }
  visit(0, 0, 0);
  return { ids, used, points: score, optima, feasible: seen.size };
}
export function record(pack, n) {
  const { id, input, tasks, start } = material(pack, n);
  const expected = exhaustive(tasks, input.minutes, start),
    production = focusPlan(tasks, input.minutes, start);
  if (
    production.score !== expected.points ||
    production.used !== expected.used ||
    lex(
      production.steps.map((t) => t.id),
      expected.ids,
    ) !== 0
  )
    throw new Error('Planner disagrees with exhaustive oracle: ' + id);
  let time = start;
  for (const step of production.steps) {
    const t = tasks.find((t) => t.id === step.id);
    if (
      !t ||
      t.done ||
      step.start !== time ||
      step.end !== (time += t.minutes * 60000) ||
      (t.due !== null && time > t.due)
    )
      throw new Error('Invalid selected schedule: ' + id);
  }
  return { id, input, expected };
}
