import test from 'node:test';
import assert from 'node:assert/strict';
import { StudyService } from './trading_terminal_study_service.mjs';
test('change inputs in an isolated simulation and keep the verified source case intact', async () => {
  const s = new StudyService();
  const a = await s.evaluate('D-0001'),
    b = await s.evaluate('D-0001', { extra: 12000 });
  assert.equal(a.modified, false);
  assert.equal(b.modified, true);
  assert.deepEqual(a.inputs, b.baseline);
  assert.ok(b.report.scores.rateInterest < a.report.scores.rateInterest);
  assert.deepEqual((await s.evaluate('D-0001')).report.scores, a.report.scores);
  for (const bad of [{ extra: -1 }, { extra: 2.5 }, { role: 'anything' }, [], null])
    await assert.rejects(s.evaluate('D-0001', bad));
});
test('mismatched reference evidence is an explicit service failure', async () => {
  const mock = {
    get: async () => ({
      inputs: { profile: 'care', month: 1, extra: 0, windfall: 100 },
      expected: {},
    }),
  };
  await assert.rejects(new StudyService(mock).evaluate('D-0001'), { status: 503 });
});
