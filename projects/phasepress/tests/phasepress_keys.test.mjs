import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, project } from '../phasepress_project.mjs';
import { tracksFor, changeKey } from '../phasepress_keys.mjs';
import { score } from '../phasepress_library.mjs';
import { encode, decode } from '../phasepress_exchange.mjs';
import { sceneCSS } from '../phasepress_render.mjs';
test('an edited material pose survives working-file roundtrip and never changes the library', () => {
  const d = fresh(),
    s = d.scenes[0],
    orig = score(s.score).tracks[1][1],
    v = [-77, 18, -43, 93, 87];
  s.edits = changeKey(s, 1, 1, v);
  assert.deepEqual(tracksFor(s)[1][1], [orig[0], ...v]);
  assert.notEqual(orig[1], -77);
  assert.match(sceneCSS(s), /translate\(-77px,18px\)/);
  assert.deepEqual(decode(encode(d)), d);
  s.edits = changeKey(s, 1, 1, null);
  assert.deepEqual(tracksFor(s)[1][1], orig);
  for (const bad of [
    [[1, 0, ...v]],
    [[3, 1, ...v]],
    [[0, 1, 101, 1, 1, 80, 99]],
    [
      [1, 1, ...v],
      [1, 1, ...v],
    ],
  ]) {
    s.edits = bad;
    assert.throws(() => project(d));
  }
});
