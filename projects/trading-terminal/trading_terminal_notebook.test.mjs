import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blank,
  restore,
  togglePin,
  recordAttempt,
} from './public/shared/tapehouse_notebook.mjs';
test('retrying replaces a missed case; reveals do not create an attempt', () => {
  let m = togglePin(blank(), 'T-0001');
  m = recordAttempt(m, 'T-0001', false);
  assert.deepEqual(recordAttempt(m, 'T-0001', null), m);
  m = recordAttempt(m, 'T-0001', true);
  assert.deepEqual(m.attempts, [{ id: 'T-0001', ok: true }]);
  assert.deepEqual(togglePin(m, 'T-0001').pins, []);
});
test('restored progress retains only bounded known case IDs and outcomes, never answers or keys', () => {
  const s = restore(
    JSON.stringify({
      v: 1,
      pins: ['F-0001', 'F-0001', 'M-7000'],
      attempts: [
        { id: 'A-0002', ok: false, answer: 'private' },
        { id: 'A-0002', ok: true },
      ],
      private: true,
    }),
  );
  assert.deepEqual(s, { v: 1, pins: ['F-0001'], attempts: [{ id: 'A-0002', ok: false }] });
  assert.deepEqual(restore('bad'), blank());
  let m = blank();
  for (let i = 1; i <= 100; i++)
    m = recordAttempt(m, 'F-' + String(i).padStart(4, '0'), true);
  assert.equal(m.attempts.length, 96);
});
