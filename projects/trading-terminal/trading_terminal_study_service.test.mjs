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

test('paired comparison preserves the exact original market metrics, even when the replay and allocation both change', async () => {
  const service = new StudyService(),
    id = 'P-0001',
    base = await service.evaluate(id),
    edited = await service.evaluate(id, { scene: 'rebound', weight: 100 });
  assert.equal(base.referenceMetrics, null);
  assert.deepEqual(edited.referenceMetrics, base.report.metrics);
  assert.notDeepEqual(edited.report.metrics, edited.referenceMetrics);
  assert.equal(edited.report.table.rows.length, 61);
  assert.equal(edited.report.chart.series[0].values[0], 10000000);
  assert.equal((await service.evaluate(id, { ...base.inputs })).modified, false);
  assert.equal(base.report.scores.bps, 210);
  assert.equal(base.report.scores.recovered, null);
});
