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
