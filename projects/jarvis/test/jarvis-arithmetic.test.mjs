import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from '../public/jarvis-math.mjs';

test('arithmetic composes unary signs, decimals and parentheses without evaluating JavaScript', () => {
  for (const [input, answer] of [['2*(3+4)', 14], ['-3*-2+6/-3', 4], ['.1+.2', 0.3], ['1+-(-2)', 3]]) {
    assert.equal(calculate(input), answer);
  }
  for (const input of ['1/0', '1+', '2(3)', 'sqrt(4)', '9999999999999999', '1'.repeat(181)]) {
    assert.throws(() => calculate(input));
  }
});
