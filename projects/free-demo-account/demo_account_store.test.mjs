import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DeskStore } from './demo_account_store.mjs';
test('free anonymous desk survives restart, without an email or a stored plaintext key', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tapehouse-')),
    file = join(dir, 'desk.sqlite');
  let db = new DeskStore(file);
  try {
    const a = db.create('Paper pilot', { n: 1 });
    assert.equal(db.db.prepare('select digest from desks').get().digest.length, 64);
    db.close();
    db = new DeskStore(file);
    assert.deepEqual(db.read(a.key), a.desk);
    assert.throws(() => db.read(a.desk.id), { status: 401 });
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
test('retries are idempotent, old revisions cannot double spend and failed mutations roll back', () => {
  const db = new DeskStore();
  try {
    const a = db.create('Desk 1', { n: 1 }),
      b = db.create('Desk 2', { n: 0 });
    const apply = (s, a) => (s.n += a.amount),
      act = { op: 'add', amount: 3 };
    assert.equal(db.change(a.key, 0, 'receipt_alpha1', act, apply).sheet.n, 4);
    assert.equal(
      db.change(a.key, 0, 'receipt_alpha1', { amount: 3, op: 'add' }, apply).version,
      1,
    );
    assert.throws(() => db.change(a.key, 0, 'receipt_alpha1', { amount: 4 }, apply), {
      status: 409,
    });
    assert.throws(() => db.change(a.key, 0, 'receipt_alpha2', act, apply), { status: 409 });
    assert.throws(() =>
      db.change(a.key, 1, 'receipt_alpha3', act, (s) => {
        s.n = 99;
        throw Error('declined');
      }),
    );
    assert.equal(db.read(a.key).sheet.n, 4);
    assert.equal(db.read(b.key).sheet.n, 0);
    assert.throws(() => db.create('<name>', {}), { status: 400 });
  } finally {
    db.close();
  }
});
