import test from 'node:test';
import assert from 'node:assert/strict';
import { routes } from '../halfway-home/halfway_home_atlas.mjs';
import { signal } from '../halfway-home/halfway_home_signals.mjs';
import { cue } from '../halfway-home/halfway_home_guide.mjs';
test('hints solve each route from its start and strictly shorten the distance from any reachable detour', () => {
  for (const r of routes) {
    const reachable = new Set([r.start]);
    for (const u of reachable) {
      const { steps, next } = cue(r, u);
      if (u === r.goal) {
        assert.deepEqual({ steps, next }, { steps: 0, next: null });
        continue;
      }
      if (u === r.start) assert.equal(steps, r.par);
      for (let k = 0; k < 4; k++) reachable.add(signal(r, u, k));
      assert.equal(cue(r, signal(r, u, next)).steps, steps - 1);
    }
  }
});
