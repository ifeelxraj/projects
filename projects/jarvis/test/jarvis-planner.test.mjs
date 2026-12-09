import test from 'node:test';
import assert from 'node:assert/strict';
import { focusPlan } from '../public/jarvis-planner.mjs';
const now = Date.UTC(2025, 4, 7, 9),
  ms = 60000;
function task(id, minutes, priority, limit = null, done = false) {
  return {
    id,
    title: `Task ${id}`,
    minutes,
    priority,
    due: limit === null ? null : now + limit * ms,
    done,
  };
}

// Independent teaching oracle: try every order, stopping when a prefix exceeds
// a deadline or the budget. Unlike production it uses neither sorting nor DP.
function oracle(tasks, horizon) {
  let best = [0, 0, 0];
  function walk(used, t, score) {
    const tuple = [score, used.size, -t || 0];
    if (
      tuple[0] > best[0] ||
      (tuple[0] === best[0] && (tuple[1] > best[1] || (tuple[1] === best[1] && tuple[2] > best[2])))
    )
      best = tuple;
    for (const a of tasks) {
      const end = t + a.minutes;
      if (a.done || used.has(a.id) || end > horizon || (a.due !== null && now + end * ms > a.due))
        continue;
      used.add(a.id);
      walk(used, end, score + { low: 1, normal: 3, high: 5 }[a.priority]);
      used.delete(a.id);
    }
  }
  walk(new Set(), 0, 0);
  return best;
}

test('finishing at a cutoff counts; an overdue or completed task does not', () => {
  const ts = [
    task(1, 8, 'high', 8),
    task(2, 10, 'high', 9),
    task(3, 2, 'low', -1),
    task(4, 3, 'normal', 10, true),
  ];
  const p = focusPlan(ts, 10, now);
  assert.deepEqual(
    p.steps.map((s) => s.id),
    [1],
  );
  assert.equal(p.steps[0].end, now + 8 * ms);
  assert.equal(p.unplanned, 2);
});
test('a shorter optimal plan wins after score and count; input order is irrelevant', () => {
  const ts = [task(4, 6, 'normal'), task(3, 4, 'normal'), task(2, 4, 'normal')];
  assert.deepEqual(
    focusPlan(ts, 6, now).steps.map((s) => s.id),
    [2],
  );
  assert.deepEqual(focusPlan(ts, 6, now), focusPlan([...ts].reverse(), 6, now));
  assert.throws(() => focusPlan(ts, 0, now));
  assert.throws(() => focusPlan([ts[0], ts[0]], 30, now));
});
test('planner agrees with all-order enumeration on independent varied small queues', () => {
  const ts = [task(1, 3, 'normal'), task(2, 5, 'high'), task(3, 2, 'low'), task(4, 4, 'normal')];
  for (const a of [0, 3, 5, 10, null])
    for (const b of [4, 5, 7, null])
      for (const c of [1, 2, 8, null])
        for (const d of [4, 9, null]) {
          const set = ts.map((t, i) => ({
            ...t,
            due: [a, b, c, d][i] === null ? null : now + [a, b, c, d][i] * ms,
          }));
          for (const h of [4, 7, 9, 14]) {
            const p = focusPlan(set, h, now);
            assert.deepEqual([p.score, p.steps.length, -p.used || 0], oracle(set, h));
            let end = now;
            const ids = new Set();
            for (const step of p.steps) {
              const t = set.find((t) => t.id === step.id);
              assert.equal(step.start, end);
              end += t.minutes * ms;
              assert.equal(step.end, end);
              assert.ok(!ids.has(t.id));
              ids.add(t.id);
              assert.ok(t.due === null || end <= t.due);
            }
          }
        }
});
