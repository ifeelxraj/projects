import test from 'node:test';
import assert from 'node:assert/strict';
import { failureLocation } from '../browser-tests/between_us_failure_location.mjs';
test('hosted browser diagnostics give a source line without echoing messages, received strings or fixture URLs', () => {
  const e = {
    code: 'ERR_ASSERTION',
    actual: 'fixture-private',
    expected: 'some text',
    stack:
      'Error: private message\n    at practiceFlow (/home/runner/work/repo/long-distance/browser-tests/second_line_practice.scenario.mjs:19:5)\n    at /elsewhere:0:0',
  };
  const out = failureLocation('second_line_practice.scenario.mjs', e);
  assert.match(
    out,
    /file=long-distance\/browser-tests\/second_line_practice.scenario.mjs,line=19,/,
  );
  assert.match(out, /Assertion failed$/);
  assert.doesNotMatch(out, /fixture-private|private message|home\/runner/);
  assert.match(
    failureLocation('second_line_practice.scenario.mjs', {
      ...e,
      actual: false,
      expected: true,
    }),
    /actual false; expected true/,
  );
  assert.throws(() => failureLocation('untrusted\n::other', e));
});
