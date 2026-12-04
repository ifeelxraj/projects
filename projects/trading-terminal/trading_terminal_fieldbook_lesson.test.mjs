import test from 'node:test';
import assert from 'node:assert/strict';
import { reserveCases } from '../finance/finance_reserve_cases.mjs';
import { windowCases } from '../stock-market/stock_market_window_cases.mjs';
import { ladderCases } from './trading_terminal_ladder_cases.mjs';
import { lotCases } from '../free-demo-account/demo_account_lot_cases.mjs';
import { question, solution, grade } from './trading_terminal_fieldbook_lesson.mjs';
test('a blind problem contains inputs, not its grading key; a reveal never records a correct answer', () => {
  for (const make of [reserveCases, windowCases, ladderCases, lotCases]) {
    const c = make().next().value,
      q = question(c),
      s = solution(c);
    assert.ok(q.data.rows.length);
    assert.equal(q.answer, undefined);
    assert.equal(q.expected, undefined);
    assert.equal(grade(c, null).correct, null);
    assert.equal(
      grade(c, q.choices.length ? s.answer : (s.answer / 100).toFixed(2)).correct,
      true,
    );
    assert.throws(() => grade(c, ''));
    assert.throws(() => grade(c, 0));
    assert.ok(s.steps.length >= 3);
  }
});
test('signed rupees are graded to the paisa and a paper mark is not a sale', () => {
  const i = lotCases();
  i.next();
  const c = i.next().value,
    n = c.expected.realised;
  assert.equal(grade(c, (n / 100).toFixed(2)).correct, true);
  assert.equal(grade(c, ((n + 1) / 100).toFixed(2)).correct, false);
  for (const s of ['NaN', '0.000', '1e2', '∞']) assert.throws(() => grade(c, s));
});
