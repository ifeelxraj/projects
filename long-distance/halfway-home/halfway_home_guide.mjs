import { signal } from './halfway_home_signals.mjs';
// Reverse search the reachable graph once per map. A hint from a detour must not replay
// the original answer from the starting squares. A solved pair has distance zero.
const cache = new WeakMap();
function distances(route) {
  if (cache.has(route)) return cache.get(route);
  const graph = new Map(),
    reach = new Set([route.start]);
  for (const u of reach) {
    if (u === route.goal) continue;
    for (let d = 0; d < 4; d++) {
      const v = signal(route, u, d);
      reach.add(v);
      if (!graph.has(v)) graph.set(v, []);
      graph.get(v).push(u);
    }
  }
  const back = new Map([[route.goal, 0]]);
  for (const [v, depth] of back)
    for (const u of graph.get(v) || []) if (!back.has(u)) back.set(u, depth + 1);
  cache.set(route, back);
  return back;
}
export function cue(route, pair) {
  const back = distances(route),
    steps = back.get(pair);
  if (steps === undefined) throw Error('No itinerary from this position.');
  if (steps === 0) return { steps, next: null };
  const next = [0, 1, 2, 3].find((d) => back.get(signal(route, pair, d)) === steps - 1);
  return { steps, next };
}
