import test from 'node:test';
import assert from 'node:assert/strict';
import { route, bookmark } from '../signal_school_address.mjs';
test('bookmarks carry only a public case address and preserve neither query nor credentials', () => {
  const id = 'sound.guide.004';
  assert.deepEqual(route('#case=' + id), ['sound', 'guide', 4]);
  assert.equal(route('#private'), null);
  assert.equal(
    bookmark('https://u:p@example.org/app/?notes=x', id),
    'https://example.org/app/#case=' + id,
  );
  assert.equal(bookmark('file:///private/name.html', id), id);
  assert.throws(() => route('#case=../../other'));
});
