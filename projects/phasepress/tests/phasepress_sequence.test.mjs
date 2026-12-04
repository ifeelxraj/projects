import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh } from '../phasepress_project.mjs';
import { arrange } from '../phasepress_sequence.mjs';
test('assembly keeps an active section through insert, reorder and removal, without mutating the old project', () => {
  const start = fresh();
  let [doc, i] = arrange(start, 0, 'add');
  assert.equal(i, 1);
  assert.equal(start.scenes.length, 1);
  const added = doc.scenes[1];
  [doc, i] = arrange(doc, i, 'up');
  assert.deepEqual(doc.scenes[i], added);
  [doc, i] = arrange(doc, i, 'remove');
  assert.deepEqual(doc, start);
  assert.throws(() => arrange(doc, 0, 'remove'));
  while (doc.scenes.length < 8) [doc, i] = arrange(doc, i, 'copy');
  assert.throws(() => arrange(doc, i, 'add'));
  assert.throws(() => arrange(doc, -1, 'up'));
});
