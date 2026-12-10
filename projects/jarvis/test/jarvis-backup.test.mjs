import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyReviewedChange,
  parseBackup,
  prepareRestore,
  readBackupFile,
  timerStatus,
} from '../public/jarvis-backup.mjs';
import { freshState, readState, STORAGE_KEY, MAX_WORKSPACE_SIZE } from '../public/jarvis-state.mjs';
import { respond } from '../public/jarvis-engine.mjs';

const NOW = Date.UTC(2030, 0, 1, 9);
const run = (s, cmd) => respond(cmd, s, NOW).state;
const current = run(freshState(), 'note: Keep my original');
const source = run(
  run(run(freshState(), 'add task Review | 15m | high | by tomorrow 17:00'), 'done T01'),
  'note: Source <draft>',
);
const incoming = {
  ...source,
  seq: 38,
  timer: { name: 'Break', start: NOW - 1000, end: NOW + 60000 },
};
const text = JSON.stringify(incoming, null, 2) + '\n';
function previewBackup(text, current, raw, now) {
  const incoming = parseBackup(text);
  return { incoming, change: prepareRestore(incoming, current, raw, now) };
}
function store(raw) {
  return {
    raw,
    writes: 0,
    getItem(k) {
      assert.equal(k, STORAGE_KEY);
      return this.raw;
    },
    setItem(k, v) {
      assert.equal(k, STORAGE_KEY);
      this.writes++;
      this.raw = v;
    },
    removeItem(k) {
      assert.equal(k, STORAGE_KEY);
      this.writes++;
      this.raw = null;
    },
  };
}

test('a real export is read locally, previewed without writes, then restored and undone exactly', async () => {
  const oldRaw = JSON.stringify(current, null, 2) + '\n';
  const db = store(oldRaw);
  const file = new Blob(['\ufeff' + text]);
  const p = previewBackup(await readBackupFile(file), current, db.raw, NOW);
  assert.equal(db.writes, 0);
  assert.equal(db.raw, oldRaw);
  assert.equal(current.notes[0].text, 'Keep my original');
  assert.equal(p.incoming.tasks[0].done, true);
  assert.equal(p.incoming.tasks[0].due, source.tasks[0].due);
  assert.ok(source.tasks[0].due > NOW);
  assert.equal(p.incoming.seq, 38);
  const accepted = applyReviewedChange(p.change, current, db, NOW + 50);
  assert.equal(db.writes, 1);
  assert.deepEqual(readState(db.raw), incoming);
  assert.deepEqual(accepted.state, incoming);
  assert.equal(run(accepted.state, 'note: Next').notes.at(-1).id, 39);
  assert.equal(accepted.state.timer.end, NOW + 60000);
  const undone = applyReviewedChange(accepted.reverse, accepted.state, db, NOW + 500);
  assert.deepEqual(undone.state, current);
  assert.equal(db.raw, oldRaw);
});

test('empty, oversized, invalid UTF-8 and malformed or ambiguous v1 data never become replacements', async () => {
  await assert.rejects(readBackupFile(new Blob([])), /nonempty/);
  await assert.rejects(
    readBackupFile({
      size: MAX_WORKSPACE_SIZE + 1,
      arrayBuffer: () => assert.fail('oversize file was read'),
    }),
    /2 MiB/,
  );
  await assert.rejects(readBackupFile(new Blob([new Uint8Array([0xff])])), /UTF-8/);
  const bad = [
    null,
    'null',
    '{',
    JSON.stringify({ ...incoming, version: 2 }),
    JSON.stringify({ ...incoming, unknown: 'extra' }),
    JSON.stringify({ ...incoming, tasks: [{ ...incoming.tasks[0], priority: 'urgent' }] }),
    JSON.stringify({ ...incoming, notes: [{ ...incoming.notes[0], id: 1 }] }),
    JSON.stringify({ ...incoming, notes: [{ ...incoming.notes[0], detail: 'not represented' }] }),
    JSON.stringify({ ...incoming, timer: { ...incoming.timer, end: NOW - 2000 } }),
  ];
  for (const raw of bad)
    assert.throws(() => previewBackup(raw, current, JSON.stringify(current), NOW));
});

test('a large legitimate exported workspace with escaped labels survives preview, save and reload', async () => {
  const s = {
    ...freshState(),
    seq: 160,
    notes: Array.from({ length: 160 }, (_, i) => ({ id: i + 1, text: '"'.repeat(1000), at: NOW })),
  };
  const raw = JSON.stringify(s, null, 2);
  assert.ok(raw.length > 300000);
  const db = store(null),
    empty = freshState();
  const p = previewBackup(await readBackupFile(new Blob([raw])), empty, null, NOW);
  const accepted = applyReviewedChange(p.change, empty, db, NOW);
  assert.deepEqual(readState(db.raw), s);
  applyReviewedChange(accepted.reverse, accepted.state, db, NOW);
  assert.equal(db.raw, null);
});

test('timer ends stay absolute; expired and future timers are never started by importing them', () => {
  const old = JSON.stringify(current);
  for (const [start, end, status] of [
    [NOW - 1500, NOW, 'expired'],
    [NOW + 1, NOW + 1000, 'future'],
  ]) {
    const obj = { ...incoming, timer: { name: 'Clock', start, end } };
    const p = previewBackup(JSON.stringify(obj), current, old, NOW);
    assert.equal(timerStatus(p.incoming.timer, NOW), status);
    assert.equal(p.change.after.timer, null);
    assert.equal(applyReviewedChange(p.change, current, store(old), NOW + 2).state.timer, null);
  }
  const p = previewBackup(text, current, old, NOW);
  assert.equal(applyReviewedChange(p.change, current, store(old), NOW + 60000).state.timer, null);
});

test('stale previews and stale undo cannot replace later edits in this tab or in persisted storage', () => {
  const db = store(JSON.stringify(current));
  const p = previewBackup(text, current, db.raw, NOW);
  const edited = run(current, 'note: Later');
  assert.throws(() => previewBackup(text, edited, db.raw, NOW), /changed/);
  assert.throws(() => applyReviewedChange(p.change, edited, db, NOW), /changed/);
  assert.equal(db.writes, 0);
  db.raw = JSON.stringify(edited);
  assert.throws(() => applyReviewedChange(p.change, current, db, NOW), /changed/);
  assert.equal(db.writes, 0);
  db.raw = JSON.stringify(current);
  const a = applyReviewedChange(p.change, current, db, NOW);
  db.raw = JSON.stringify(edited);
  assert.throws(() => applyReviewedChange(a.reverse, a.state, db, NOW), /changed/);
  assert.equal(db.raw, JSON.stringify(edited));
});

test('storage failure keeps the live desk; an exhausted imported ID sequence does not produce invalid data', () => {
  const old = JSON.stringify(current);
  const p = previewBackup(text, current, old, NOW);
  const db = store(old);
  db.setItem = () => {
    throw new Error('quota');
  };
  assert.throws(() => applyReviewedChange(p.change, current, db, NOW), /was kept/);
  assert.equal(db.raw, old);
  const full = { ...freshState(), seq: 1_000_000_000 };
  for (const cmd of ['task New', 'note: New']) {
    const r = respond(cmd, full, NOW);
    assert.equal(r.kind, 'error');
    assert.equal(r.state, full);
  }
});
