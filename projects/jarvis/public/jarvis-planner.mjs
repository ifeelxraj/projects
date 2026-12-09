/** Deadline-aware single-person focus blocks. No calendar, network or state writes. */
export const POINTS = Object.freeze({ low: 1, normal: 3, high: 5 });
export const MAX_TASKS = 120;
export const MAX_MINUTES = 240;

function lexEarlier(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] !== b[i]) return a[i] < b[i];
  }
  return a.length < b.length;
}

function better(a, b) {
  if (!b) return true;
  if (a.score !== b.score) return a.score > b.score;
  if (a.ids.length !== b.ids.length) return a.ids.length > b.ids.length;
  if (a.used !== b.used) return a.used < b.used;
  return lexEarlier(a.ids, b.ids);
}

/**
 * All open tasks are available now and are indivisible. For any feasible subset,
 * earliest-deadline-first is a feasible order. dp[t] retains the best ordered
 * prefix of exactly t minutes. Descending updates never reuse the current task.
 */
export function focusPlan(tasks, minutes, now) {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_MINUTES || !Number.isFinite(now)) {
    throw new Error(`Choose a focus block of 1–${MAX_MINUTES} whole minutes.`);
  }
  if (!Array.isArray(tasks) || tasks.length > MAX_TASKS) throw new Error('Invalid task queue.');
  const ids = new Set();
  const open = tasks
    .filter((t) => {
      if (
        !Number.isSafeInteger(t.id) ||
        t.id < 1 ||
        ids.has(t.id) ||
        !Object.hasOwn(POINTS, t.priority) ||
        !Number.isInteger(t.minutes) ||
        t.minutes < 1 ||
        t.minutes > MAX_MINUTES ||
        (t.due !== null && !Number.isSafeInteger(t.due)) ||
        typeof t.done !== 'boolean'
      ) {
        throw new Error('Invalid task in the queue.');
      }
      ids.add(t.id);
      return !t.done;
    })
    .sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity) || a.id - b.id);
  const dp = new Array(minutes + 1);
  dp[0] = { score: 0, used: 0, ids: [] };
  for (const t of open) {
    const limit = t.due === null ? minutes : Math.min(minutes, Math.floor((t.due - now) / 60000));
    for (let end = limit; end >= t.minutes; end--) {
      const prev = dp[end - t.minutes];
      if (!prev) continue;
      const next = { score: prev.score + POINTS[t.priority], used: end, ids: [...prev.ids, t.id] };
      if (better(next, dp[end])) dp[end] = next;
    }
  }
  const best = dp.reduce((a, b) => (better(b, a) ? b : a));
  const byId = new Map(open.map((t) => [t.id, t]));
  let offset = 0;
  const steps = best.ids.map((id) => {
    const task = byId.get(id),
      start = now + offset * 60000;
    offset += task.minutes;
    return { id, title: task.title, minutes: task.minutes, start, end: now + offset * 60000 };
  });
  return { minutes, used: best.used, score: best.score, steps, unplanned: open.length - steps.length };
}
