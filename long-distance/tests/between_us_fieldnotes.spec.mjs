import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldLink, fieldCode } from '../shared/between_us_fieldnotes.mjs';
test('public activity postcards keep the current host but discard credentials, query and previous fragments', () => {
  const link = fieldLink(
    'https://a:b@example.org:8443/mixtape/?another=tab#room=private',
    'lantern-relay',
    'pass',
    'v1.abc',
  );
  assert.equal(link, 'https://example.org:8443/lantern-relay/#pass=v1.abc');
  assert.equal(fieldCode(new URL(link).hash, 'pass'), 'v1.abc');
  assert.throws(() => fieldLink('file:///tmp', 'a', 'test', '1'));
});
test('reject ambiguous, oversized and empty postcards; allow ordinary page anchors', () => {
  for (const h of [
    '#pass=',
    '#pass=one&pass=two',
    '#pass=x&room=other',
    '#pass=' + 'a'.repeat(161),
  ])
    assert.throws(() => fieldCode(h, 'pass'));
  assert.equal(fieldCode('#main', 'pass'), null);
});
