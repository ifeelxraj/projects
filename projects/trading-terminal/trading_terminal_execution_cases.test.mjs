import test from 'node:test';
import assert from 'node:assert/strict';
import {
  executionCases,
  checkExecution,
  executionStudy,
} from './trading_terminal_execution_cases.mjs';
test('all 800 block/clip references reconcile against cash movements in two independent paper exchanges', () => {
  const rows = [...executionCases()];
  assert.equal(rows.length, executionStudy.count);
  assert.equal(new Set(rows.map((c) => JSON.stringify(c.inputs))).size, 800);
  assert.equal(new Set(rows.map((c) => c.id)).size, 800);
  for (const c of rows) checkExecution(c);
  for (const fn of [
    (s) => s.block < s.paced,
    (s) => s.paced < s.block,
    (s) => s.blockFilled < s.pacedFilled,
    (s) => s.blockOpportunity > 0,
    (s) => s.blockOpportunity < 0,
    (s) => s.paced < 0,
  ])
    assert.ok(rows.some((c) => fn(c.expected)));
  const bad = structuredClone(rows.at(-1));
  bad.expected.paced++;
  assert.throws(() => checkExecution(bad));
});
