import test from 'node:test';
import assert from 'node:assert/strict';
import { letter, save, letters } from '../open-when/open_when_letters.mjs';
import { eligible } from '../open-when/open_when_letters.mjs';
import { unseal } from '../open-when/open_when_letters.mjs';
import { mailbox } from '../open-when/open_when_letters.mjs';
import { pack, unpack } from '../open-when/open_when_post.mjs';
import { seal, unlock } from '../open-when/open_when_seal.mjs';
import { occasions } from '../open-when/open_when_letters.mjs';
import { promptFor } from '../open-when/open_when_prompts.mjs';

const draft = {
  id: 'a',
  title: 'A little sunshine',
  body: 'Fictional writing sample.',
  signature: 'With love',
};
test('envelopes keep an occasion and sign-off and reject incomplete writing', () => {
  assert.equal(letter(draft).occasion, 'just because');
  assert.throws(() => letter({ ...draft, body: ' ' }));
  assert.throws(() => letters([draft, draft]));
  assert.equal(save(save([], draft), { ...draft, body: 'Revised' }).length, 1);
});

test('open-on dates use calendar days inclusively and allow undated letters', () => {
  const e = letter({ ...draft, after: '2030-03-01' });
  assert.ok(!eligible(e, '2030-02-28'));
  assert.ok(eligible(e, '2030-03-01'));
  assert.ok(eligible(letter(draft), '2030-01-01'));
  assert.throws(() => letter({ ...draft, after: '2030-02-30' }));
});
test('a kept envelope remembers its first opening without changing on reread', () => {
  const r = save([], { ...draft, after: '2030-03-01', box: 'received' });
  assert.throws(() => unseal(r, 'a', '2030-02-01'));
  const n = unseal(r, 'a', '2030-03-01');
  assert.equal(unseal(n, 'a', '2030-04-01')[0].opened, '2030-03-01');
});
test('mailbox searches envelope labels, never reveals a sealed message by searching its body', () => {
  const rows = save([], { ...draft, after: '2030-03-01' });
  assert.equal(mailbox(rows, { query: 'fictional' }).length, 0);
  assert.equal(mailbox(rows, { query: 'sunshine' }).length, 1);
  assert.equal(mailbox(rows, { onlyReady: true, today: '2029-01-01' }).length, 0);
});
test('a shared envelope has no sender notebook identity or read receipt', () => {
  const e = unpack(pack({ ...draft, opened: '2026-11-01' }), 'new');
  assert.equal(e.id, 'new');
  assert.equal(e.box, 'received');
  assert.equal(e.opened, '');
  assert.equal(e.body, draft.body);
  assert.throws(() => unpack('e30', 'b'));
});
test('a passphrase-sealed letter round trips through authenticated encryption', async () => {
  const phrase = 'fictional test phrase',
    s = await seal(pack(draft), phrase);
  assert.ok(!s.includes(draft.title));
  assert.equal(unpack(await unlock(s, phrase), 'read').body, draft.body);
  await assert.rejects(unlock(s, 'another test phrase'), /Could not open/);
  await assert.rejects(seal('short', 'tiny'), /12/);
});
test('sealed envelope parsing rejects foreign versions and invalid sizes before decryption', async () => {
  for (const v of ['v2.s.n.c', 'v1.AA.AA.AA', 'x'.repeat(8000)])
    await assert.rejects(unlock(v, 'fictional test phrase'));
});
test('every envelope occasion has rotating writing prompts', () => {
  for (const o of occasions) {
    assert.notEqual(promptFor(o, 0), promptFor(o, 1));
    assert.equal(promptFor(o, 0), promptFor(o, 2));
  }
});
