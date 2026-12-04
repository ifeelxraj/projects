import test from 'node:test';
import assert from 'node:assert/strict';
import { editions, starter } from '../phasepress_starters.mjs';
import { brief } from '../phasepress_brief.mjs';
import { encode, decode } from '../phasepress_exchange.mjs';
import { site } from '../phasepress_render.mjs';
test('each starter is an independent editable site with fitting Claude direction and valid export', () => {
  const titles = new Set();
  for (const { id, name, goal } of editions) {
    const doc = starter(id);
    assert.equal(doc.name, name);
    assert.deepEqual(decode(encode(doc)), doc);
    const prompt = brief(doc, goal),
      html = site(doc);
    for (const s of doc.scenes) {
      assert.ok(html.includes(s.title) && prompt.includes(s.score) && !titles.has(s.title));
      titles.add(s.title);
    }
    doc.scenes[0].title = 'Local changes';
    assert.notEqual(starter(id).scenes[0].title, doc.scenes[0].title);
  }
  assert.equal(titles.size, 8);
  assert.throws(() => starter('__proto__'));
});
