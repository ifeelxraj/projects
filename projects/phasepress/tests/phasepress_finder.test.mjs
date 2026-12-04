import test from 'node:test';
import assert from 'node:assert/strict';
import { find, link, linked } from '../phasepress_finder.mjs';
import { scores } from '../phasepress_library.mjs';
test('the shelf visits all published scores once, mixes collections and supports combined intent queries', () => {
  const all = find('');
  assert.equal(new Set(all.map((s) => s.id)).size, 480);
  assert.equal(all.length, 480);
  assert.equal(new Set(all.slice(0, 20).map((s) => s.key)).size, 20);
  assert.equal(find('orbit').length, 24);
  assert.ok(find('', 'prism tension').length);
  assert.deepEqual(find('', 'a nonexistent phrase'), []);
});
test('bookmarks include only the public score and reject unknown or mixed fragments', () => {
  const s = scores.at(-1),
    u = new URL(link('https://u:p@example.org/studio/?draft=private#local', s.id));
  assert.equal(u.username + u.password + u.search, '');
  assert.equal(linked(u.hash), s);
  assert.equal(linked('#work'), null);
  for (const hash of ['#score=none', '#score=orbit-gather&draft=foo', '#score=not-real'])
    assert.throws(() => linked(hash));
});
