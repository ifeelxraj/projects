import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fieldLink,
  fieldCode,
  followPostcards,
  copyCard,
} from '../shared/between_us_fieldnotes.mjs';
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

test('new passes on the same page load, but skip links, unrelated fragments and cleanup leave the local turn intact', () => {
  const env = new EventTarget();
  env.location = { hash: '#main' };
  const seen = [],
    errors = [];
  const stop = followPostcards(
    'pass',
    (v) => seen.push(v),
    (e) => errors.push(e.message),
    env,
  );
  const go = (h) => {
    env.location.hash = h;
    env.dispatchEvent(new Event('hashchange'));
  };
  for (const hash of ['#pass=one', '#main', '#slip=other', '#pass=two', '#pass=']) go(hash);
  stop();
  go('#pass=ignored');
  assert.deepEqual(seen, [null, 'one', 'two']);
  assert.equal(errors.length, 1);
});

test('a delayed clipboard failure never reopens an old fallback after an edit or after a timetable is removed', async () => {
  for (const stale of ['edited', 'removed', 'current']) {
    const button = { isConnected: true },
      notes = [],
      field = {
        value: '',
        hidden: true,
        focus() {
          this.focused = true;
        },
        select() {
          this.selected = true;
        },
      };
    let finish;
    const clear = copyCard(
      button,
      field,
      () => 'https://site.invalid/example/#pass=x',
      (s) => notes.push(s),
      () => new Promise((r) => (finish = r)),
    );
    const pending = button.onclick();
    if (stale === 'edited') clear();
    if (stale === 'removed') button.isConnected = false;
    finish(false);
    await pending;
    assert.equal(field.hidden, stale !== 'current');
    assert.equal(notes.length, stale === 'current' ? 1 : 0);
    if (stale === 'current') {
      assert.equal(field.selected, true);
      assert.equal(field.focused, true);
    } else assert.equal(field.value, '');
  }
});
