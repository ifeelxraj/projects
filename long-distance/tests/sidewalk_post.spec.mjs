import test from 'node:test';
import assert from 'node:assert/strict';
import { stops } from '../sidewalk-post/sidewalk_post_stops.mjs';
import {
  fromStop,
  trip,
  mark,
  partner,
  pack,
  unpack,
  complete,
} from '../sidewalk-post/sidewalk_post_route.mjs';
test('every stop makes a distinct, deliverable short walk with a seated version and a reciprocal prompt', () => {
  for (const key of ['id', 'title', 'outside', 'inside', 'reply'])
    assert.equal(new Set(stops.map((s) => s[key])).size, stops.length);
  for (const s of stops) {
    assert.match(s.id, /^[a-z]+(?:-[a-z]+)*$/);
    for (const key of ['outside', 'inside', 'reply']) assert.ok(s[key].length >= 22);
    let r = fromStop(s.id);
    assert.equal(r.ids[0], s.id);
    assert.equal(
      r.ids.length,
      Math.min(3, stops.filter((x) => x.trail === s.trail).length),
    );
    for (const seat of ['blue', 'gold']) {
      assert.equal(r.seat, seat);
      for (let i = 0; i < r.ids.length; i++) r = mark(r, i);
      r = unpack(pack(partner(r)));
    }
    assert.ok(complete(r));
    assert.ok(pack(r).length <= 160);
  }
});
test('a stamp cannot write another seat and old route links remain independent snapshots', () => {
  const r = fromStop(stops[0].id),
    next = mark(r, 0);
  assert.equal(next.gold, 0);
  assert.deepEqual(mark(next, 0), r);
  assert.equal(r.blue, 0);
  assert.throws(() => mark(r, 3));
  for (const code of [
    'w1.unknown.0.0.gold',
    pack(r) + '\n',
    pack(r).replace('blue', 'host'),
  ])
    assert.throws(() => unpack(code));
  assert.throws(() => trip([r.ids[0]], 2));
  assert.throws(() => trip([r.ids[0], r.ids[0]]));
});
