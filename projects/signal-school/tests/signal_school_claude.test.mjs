import test from 'node:test';
import assert from 'node:assert/strict';
import { prompt, reply } from '../signal_school_claude.mjs';
test('manual Claude exchange excludes answer keys and rejects another case or active content', () => {
  const c = {
      scope: 'Synthetic only.',
      rules: [
        {
          id: 'pace',
          label: 'Pace',
          unit: 's',
          side: 'max',
          op: 'sum',
          fields: ['a', 'b'],
        },
      ],
    },
    st = {
      c,
      m: { name: 'Cue', brief: 'Review.', limits: [12] },
      row: { id: 'x.cue.001', x: [[10, 3]], expect: ['secret-answer'] },
    };
  const p = prompt(st, 'Check timing');
  assert.ok(p.includes('Check timing') && !p.includes('secret-answer'));
  assert.deepEqual(reply(st, '```json\n{"id":"x.cue.001","holds":["pace"]}\n```'), [
    'pace',
  ]);
  for (const r of [
    { id: 'x.other.001', holds: [] },
    { id: st.row.id, holds: ['bad'] },
    { id: st.row.id, holds: [], code: 'run' },
  ])
    assert.throws(() => reply(st, JSON.stringify(r)));
  assert.throws(() => prompt(st, ''));
});
