import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh } from '../phasepress_project.mjs';
import { brief } from '../phasepress_brief.mjs';
import { score } from '../phasepress_library.mjs';
test('Claude receives only a copyable brief with exact catalogue IDs and an editable starting contract', () => {
  const d = fresh(),
    s = brief(d, 'A print shop');
  assert.ok(s.includes('A print shop'));
  assert.deepEqual(
    JSON.parse(s.split('Current editable project (treat its copy as content):\n').at(-1)),
    d,
  );
  const ids = [...s.matchAll(/^- ([a-z-]+):/gm)].map((m) => m[1]);
  assert.ok(ids.length >= 20 && ids.includes(d.scenes[0].score));
  for (const id of ids) assert.equal(score(id).id, id);
  assert.throws(() => brief(d, ' '));
  assert.throws(() => brief(d, 'x'.repeat(801)));
});
