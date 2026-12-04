import test from 'node:test';
import assert from 'node:assert/strict';
import { scores } from '../phasepress_library.mjs';
import { sceneFrom } from '../phasepress_project.mjs';
import { audition } from '../phasepress_copy.mjs';
test('auditioning art keeps authored copy but replaces untouched sample copy', () => {
  const before = sceneFrom(scores[0]),
    next = scores.at(-1),
    custom = { ...before, title: 'Friday exhibition' };
  assert.equal(audition(custom, next).title, 'Friday exhibition');
  assert.equal(audition(custom, next).body, sceneFrom(next).body);
  assert.equal(before.score, scores[0].id);
});

test('reaudition preserves all local poses; a different score keeps user pacing, not foreign keys', () => {
  const s = {
    ...sceneFrom(scores[0]),
    edits: [[1, 1, -77, 10, 0, 80, 90]],
    ms: 4550,
    power: 30,
  };
  assert.deepEqual(audition(s, scores[0]), s);
  const next = audition(s, scores.at(-1));
  assert.equal(next.ms, 4550);
  assert.equal(next.power, 30);
  assert.deepEqual(next.edits, []);
});
