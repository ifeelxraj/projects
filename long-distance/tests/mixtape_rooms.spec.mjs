import test from 'node:test';
import assert from 'node:assert/strict';
import { Rooms } from '../server/mixtape_rooms.mjs';

test('a random capability is required and snapshots never disclose it', () => {
  const rooms = new Rooms(),
    a = rooms.create(),
    b = rooms.create();
  assert.notEqual(a.key, b.key);
  assert.throws(() => rooms.snapshot(a.id, b.key), /unavailable/);
  assert.ok(!JSON.stringify(rooms.snapshot(a.id, a.key)).includes(a.key));
});

test('rooms expire on inactivity or absolute lifetime and capacity is reclaimed', () => {
  let now = 0;
  const rooms = new Rooms({ now: () => now, limit: 1, idle: 5, life: 10 }),
    a = rooms.create();
  assert.throws(() => rooms.create());
  now = 4;
  rooms.snapshot(a.id, a.key);
  now = 8;
  rooms.snapshot(a.id, a.key);
  now = 10;
  assert.throws(() => rooms.snapshot(a.id, a.key));
  const b = rooms.create();
  now = 16;
  assert.throws(() => rooms.snapshot(b.id, b.key));
});

test('simultaneous partners cannot overwrite a newer queue revision', async () => {
  const rooms = new Rooms(),
    { id, key } = rooms.create();
  const first = await rooms.apply(id, key, 0, { kind: 'dedicate', text: 'hi' });
  assert.equal(first.revision, 1);
  await assert.rejects(
    rooms.apply(id, key, 0, { kind: 'dedicate', text: 'old' }),
    (e) => e.status === 409,
  );
  await assert.rejects(rooms.apply(id, key, 1, { kind: '???' }));
  assert.equal(rooms.snapshot(id, key).state.dedication, 'hi');
  assert.equal(rooms.snapshot(id, key).revision, 1);
});

test('closing a room invalidates the invitation for both devices', () => {
  const r = new Rooms(),
    a = r.create();
  assert.throws(() => r.close(a.id, 'wrong'));
  r.close(a.id, a.key);
  assert.throws(() => r.snapshot(a.id, a.key));
});

test('listener presence counts devices without exposing identities and ages out', () => {
  let t = 0;
  const r = new Rooms({ now: () => t }),
    a = r.create();
  r.snapshot(a.id, a.key, 'listenerA');
  assert.equal(r.snapshot(a.id, a.key, 'listenerB').listeners, 2);
  t = 21000;
  const s = r.snapshot(a.id, a.key, 'listenerB');
  assert.equal(s.listeners, 1);
  assert.ok(!JSON.stringify(s).includes('listenerB'));
});
