import test from 'node:test';
import assert from 'node:assert/strict';
import { charts } from '../lantern-relay/lantern_relay_atlas.mjs';
import {
  table,
  owner,
  pass,
  flip,
  remaining,
  stamp,
  unstamp,
  sky,
} from '../lantern-relay/lantern_relay_table.mjs';
test('every constellation can be finished by handing the exact partial switchboard to the other seat', () => {
  assert.equal(charts.length, 120);
  assert.equal(new Set(charts.map(([g]) => g)).size, charts.length);
  for (const [goal] of charts) {
    let t = table(goal);
    const moves = remaining(t);
    assert.equal(new Set(moves.map(owner)).size, 2);
    for (const seat of ['Moon', 'Sun']) {
      for (const i of moves.filter((i) => owner(i) === seat)) t = flip(t, i);
      t = unstamp(stamp(pass(t)));
    }
    assert.equal(sky(t.keys), goal);
    assert.deepEqual(remaining(t), []);
  }
});
test('wrong seat, fabricated goal, markup and loose encodings do not mutate the game', () => {
  const t = table();
  assert.throws(() => flip(t, 1));
  assert.throws(() => flip(t, -1));
  assert.deepEqual(flip(flip(t, 0), 0), t);
  for (const code of [
    'v2.000.000.m',
    'v1.000.000.m',
    'v1.a1b.999.x',
    stamp(t) + '\n',
    '<bad>',
  ])
    assert.throws(() => unstamp(code));
});
