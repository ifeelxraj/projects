import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, readState } from '../public/jarvis-state.mjs';

test('storage preserves the last sequence number after deletion and rejects out-of-range IDs', () => {
  const s = { ...freshState(), seq: 6, notes: [{ id: 2, text: 'Keep the sketch', at: 0 }] };
  assert.deepEqual(readState(JSON.stringify(s)), s);
  assert.deepEqual(readState(null), freshState());
  for (const changed of [{ ...s, seq: 1 }, { ...s, notes: [s.notes[0],s.notes[0]] }, { ...s, version: 2 }]) {
    assert.throws(() => readState(JSON.stringify(changed)));
  }
});
