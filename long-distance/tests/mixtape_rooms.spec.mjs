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

test('presence is tied to admitted seats, not arbitrary client-supplied ids', () => {
  let t = 0;
  const r = new Rooms({ now: () => t }),
    h = r.create(),
    g = r.request(h.id, h.inviteKey, 'Guest');
  assert.equal(r.snapshot(h.id, h.key, 'pretend').listeners, 1);
  assert.throws(() => r.snapshot(h.id, g.key));
  const first = r.snapshot(h.id, h.key);
  r.decide(h.id, h.key, first.waiting[0].id, true);
  assert.equal(r.snapshot(h.id, g.key).listeners, 2);
  t = 21000;
  assert.equal(r.snapshot(h.id, g.key).listeners, 1);
  t += 180001;
  assert.throws(() => r.snapshot(h.id, g.key));
  assert.equal(r.snapshot(h.id, h.key).people.length, 1);
});
