import test from 'node:test';
import assert from 'node:assert/strict';
import { adjacent } from '../phasepress_transport.mjs';
import { scores } from '../phasepress_library.mjs';
import { pose } from '../phasepress_motion.mjs';
test('key navigation sees all materials, stops at endpoints and never lands on the current key if another exists', () => {
  const t = scores[0].tracks;
  let p = 0,
    visited = [0];
  while (p < 1) {
    const next = adjacent(t, p, 1);
    assert.ok(next > p);
    assert.equal(adjacent(t, next, -1), p);
    p = next;
    visited.push(p);
  }
  assert.equal(visited.length, new Set(t.flat().map((f) => f[0])).size);
  assert.equal(adjacent(t, 1, 1), 1);
  assert.equal(adjacent(t, 0, -1), 0);
  assert.equal(pose(t[0][0], 0), pose(t[1].at(-1), 100));
});
