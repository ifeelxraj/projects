import test from 'node:test';
import assert from 'node:assert/strict';
import { studyAt, StudyStore, validateInputs } from './trading_terminal_studies.mjs';
test('a bounded lookup selects one reviewed shard, never a caller-supplied path', async () => {
  const { s, relative, offset } = studyAt('D-0840');
  assert.equal(relative, 'projects/finance/studies/payoff/finance_payoff_021.jsonl');
  assert.equal(offset, 39);
  for (const id of ['D-0000', 'D-0841', 'd-0001', 'D-0001/..', 'A-0002', false])
    assert.throws(() => studyAt(id));
  assert.throws(() =>
    validateInputs(s, { profile: 'workshop', extra: '0', windfall: 0, month: 1 }),
  );
  await assert.rejects(new StudyStore('/absent-study-root').get('D-0001'), { status: 503 });
});
