import test from 'node:test';
import assert from 'node:assert/strict';
import { journal } from '../phasepress_history.mjs';
test('undo restores section selections; view-only changes are ignored, branched redo is cleared and memory is bounded', () => {
  const h = journal(2);
  h.edit({ v: 1 }, 0, { v: 1 });
  assert.deepEqual(h.available(), [false, false]);
  h.edit({ v: 1 }, 1, { v: 2 });
  h.edit({ v: 2 }, 2, { v: 3 });
  h.edit({ v: 3 }, 3, { v: 4 });
  assert.deepEqual(h.undo({ v: 4 }, 4), [{ v: 3 }, 3]);
  assert.deepEqual(h.undo({ v: 3 }, 3), [{ v: 2 }, 2]);
  assert.equal(h.undo({ v: 2 }, 2), null);
  assert.deepEqual(h.redo({ v: 2 }, 2), [{ v: 3 }, 3]);
  h.edit({ v: 3 }, 3, { v: 7 });
  assert.deepEqual(h.available(), [true, false]);
});
