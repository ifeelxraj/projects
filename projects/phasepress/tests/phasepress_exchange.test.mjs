import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh } from '../phasepress_project.mjs';
import { encode, decode, LIMIT } from '../phasepress_exchange.mjs';
test('editable JSON is round trippable even in a single model reply fence; extra code cannot sneak into a project', () => {
  const d = fresh();
  assert.deepEqual(decode(encode(d)), d);
  assert.deepEqual(decode('```json\n' + encode(d) + '\n```'), d);
  for (const invalid of [
    JSON.stringify({ ...d, html: '<script>foo</script>' }),
    JSON.stringify({ ...d, scenes: [{ ...d.scenes[0], url: 'https://example.com' }] }),
    '{} afterword',
    ' '.repeat(LIMIT + 1),
    JSON.stringify({ ...d, scenes: [] }),
    JSON.stringify({ ...d, scenes: [{ ...d.scenes[0], score: 'missing' }] }),
  ])
    assert.throws(() => decode(invalid));
});
