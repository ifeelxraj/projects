import test from 'node:test';
import assert from 'node:assert/strict';
import { compassKey } from '../halfway-home/halfway_home_keys.mjs';
test('only unmodified, discrete arrow presses request a signal', () => {
  for (const [i, key] of ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].entries())
    assert.equal(compassKey({ key }), i);
  for (const field of [
    'altKey',
    'ctrlKey',
    'metaKey',
    'shiftKey',
    'repeat',
    'defaultPrevented',
  ])
    assert.equal(compassKey({ key: 'ArrowUp', [field]: true }), null);
  for (const key of ['Tab', 'Enter', ' ', 'Home', 'w'])
    assert.equal(compassKey({ key }), null);
});
