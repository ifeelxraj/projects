import test from 'node:test';
import assert from 'node:assert/strict';
import { turnLog } from '../halfway-home/halfway_home_log.mjs';
test('undo restores exact positions (including packed zero), ignores blocked signals and respects the seat boundary', () => {
  const l = turnLog();
  l.record(0, 4, 1);
  l.record(4, 4, 0);
  assert.deepEqual(l.recent(), [1]);
  assert.equal(l.undo(), 0);
  assert.equal(l.undo(), null);
  for (let i = 0; i < 40; i++) l.record(i, i + 1, i % 4);
  assert.equal(l.recent().length, 8);
  for (let i = 39; i >= 8; i--) assert.equal(l.undo(), i);
  assert.equal(l.undo(), null);
  l.record(3, 4, 0);
  l.clear();
  assert.deepEqual(l.recent(), []);
});
