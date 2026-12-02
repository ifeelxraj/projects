import test from 'node:test';
import assert from 'node:assert/strict';
import { routes, lookup } from '../halfway-home/halfway_home_atlas.mjs';
import { signal } from '../halfway-home/halfway_home_signals.mjs';
// Independent verifier uses row/column coordinates and explicitly traverses the product graph.
function street(mask, i, dir) {
  const r = Math.floor(i / 4),
    c = i % 4;
  const [row, col] = [
    [r - 1, c],
    [r, c + 1],
    [r + 1, c],
    [r, c - 1],
  ][dir];
  const next = 4 * row + col;
  return Math.min(row, col) < 0 || Math.max(row, col) > 3 || Boolean(mask & (1 << next))
    ? i
    : next;
}
function distances(start, adj) {
  const q = [start],
    d = new Map([[start, 0]]);
  for (let n = 0; n < q.length; n++) {
    const u = q[n];
    for (const v of adj(u))
      if (!d.has(v)) {
        d.set(v, d.get(u) + 1);
        q.push(v);
      }
  }
  return d;
}
test('every map pair has one shortest joint route and every reachable detour has a way home', () => {
  const ids = new Set(),
    layouts = new Set(),
    names = new Set();
  for (const r of routes) {
    assert.equal(lookup(r.id), r);
    assert.ok(!ids.has(r.id) && !names.has(r.label));
    ids.add(r.id);
    names.add(r.label);
    const layout = [...r.walls].sort((a, b) => a - b).join('.');
    assert.ok(!layouts.has(layout));
    layouts.add(layout);
    const edges = r.walls.map((mask, seat) => {
      assert.ok(Number.isInteger(mask) && mask > 0 && mask < 65536);
      const cells = Array.from({ length: 16 }, (_, i) => i).filter(
        (i) => !(mask & (1 << i)),
      );
      assert.ok(cells.length >= 10 && cells.length <= 13);
      const i = seat ? r.start % 16 : Math.floor(r.start / 16),
        g = seat ? r.goal % 16 : Math.floor(r.goal / 16);
      assert.ok(cells.includes(i) && cells.includes(g));
      const moves = Array.from({ length: 16 }, (_, u) =>
        [0, 1, 2, 3].map((k) => street(mask, u, k)),
      );
      const solo = distances(i, (u) => moves[u]);
      assert.equal(solo.size, cells.length);
      assert.ok(solo.get(g) >= 2 && solo.get(g) < r.par);
      return moves;
    });
    const q = [r.start],
      depth = new Map([[r.start, 0]]),
      ways = new Map([[r.start, 1]]),
      parent = new Map(),
      back = new Map();
    for (let n = 0; n < q.length; n++) {
      const u = q[n];
      for (let j = 0; j < 4; j++) {
        const v = edges[0][u >> 4][j] * 16 + edges[1][u % 16][j];
        assert.equal(signal(r, u, j), v);
        if (!back.has(v)) back.set(v, []);
        back.get(v).push(u);
        if (!depth.has(v)) {
          depth.set(v, depth.get(u) + 1);
          ways.set(v, ways.get(u));
          parent.set(v, u);
          q.push(v);
        } else if (depth.get(v) === depth.get(u) + 1)
          ways.set(v, Math.min(2, ways.get(v) + ways.get(u)));
      }
    }
    assert.equal(depth.get(r.goal), r.par, r.id);
    assert.equal(ways.get(r.goal), 1, r.id);
    const band = Math.floor((Number(r.serial) - 1) / 8);
    assert.ok(r.par >= [5, 8, 11][band] && r.par <= [7, 10, 14][band]);
    assert.equal(distances(r.goal, (u) => back.get(u) || []).size, depth.size);
    let aWait = false,
      bWait = false;
    for (let u = r.goal; u !== r.start; ) {
      const prev = parent.get(u);
      aWait ||= prev >> 4 === u >> 4;
      bWait ||= prev % 16 === u % 16;
      u = prev;
    }
    assert.ok(aWait && bWait, r.id);
  }
});
test('an unknown route or bearing is not silently played', () => {
  assert.throws(() => lookup('__proto__'));
  for (const dir of [null, -1, 4, 'north'])
    assert.throws(() => signal(routes[0], routes[0].start, dir));
});
