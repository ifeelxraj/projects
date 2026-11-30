import test from 'node:test';
import assert from 'node:assert/strict';
import { serving } from './between_us_http_fixture.mjs';
import { app } from '../server/between_us_app.mjs';
import { Rooms } from '../server/mixtape_rooms.mjs';
import { roomApi } from '../server/mixtape_api.mjs';
import { RoomClient } from '../mixtape/mixtape_client.mjs';
import { roomClock } from '../mixtape/mixtape_clock.mjs';

const status = (n) => (e) => e.status === n;
test('invitation is request-only; pending and rejected seats have no access on either transport', () => {
  let lookups = 0;
  const rooms = new Rooms({
    lookupTitle: async () => {
      lookups++;
      return 'June';
    },
  });
  return serving(app(roomApi(rooms)), async (base) => {
    const c = new RoomClient((u, o) => fetch(base + u, o)),
      h = await c.create('Raj', 1),
      inv = { id: h.id, key: h.inviteKey };
    assert.ok(!('key' in h));
    assert.notEqual(h.hostKey, inv.key);
    assert.equal(
      (
        await fetch(base + '/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ listener: 'obsolete-client' }),
        })
      ).status,
      409,
    );
    const join = (name) => c.session(inv, 'request', { name }),
      g = await join('June');
    assert.deepEqual(Object.keys(g).sort(), ['id', 'key', 'status']);
    assert.notEqual(g.key, h.hostKey);
    assert.notEqual(g.key, inv.key);
    for (const [a, code] of [
      [inv, 404],
      [g, 403],
    ]) {
      for (const op of [
        'read',
        'clock',
        'sync-check',
        'watch',
        'edit',
        'title',
        'chat',
        'close',
        'admit',
        'decline',
        'remove-guest',
        'import',
        'library',
      ])
        await assert.rejects(
          c.session(a, op, {
            url: 'https://youtu.be/abcdefghijk',
            text: 'hi',
            cmd: 'status',
          }),
          status(code),
        );
      for (const method of ['GET', 'POST', 'DELETE']) {
        const r = await fetch(base + '/api/rooms/' + a.id, {
          method,
          headers: { Authorization: 'Bearer ' + a.key, 'Content-Type': 'application/json' },
          ...(method === 'POST'
            ? { body: JSON.stringify({ revision: 0, action: { kind: 'heart' } }) }
            : {}),
        });
        assert.equal(r.status, code);
      }
    }
    assert.equal(lookups, 0);
    await assert.rejects(c.session(h, 'request', { name: 'Fake' }), status(404));
    const hRead = await c.read(h);
    await c.session(h, 'decline', { target: hRead.waiting[0].id });
    assert.deepEqual(await c.session(g, 'admission'), { status: 'declined' });
    await assert.rejects(c.read(g), status(403));
    await assert.rejects(join(' '), status(422));
    await assert.rejects(join('Raj'), status(409));
    const first = await join('June'),
      second = await join('Sky');
    const waiting = (await c.read(h)).waiting;
    const wins = await Promise.allSettled(
      waiting.map((m) => c.session(h, 'admit', { target: m.id })),
    );
    assert.equal(wins.filter((r) => r.status === 'fulfilled').length, 1);
    assert.equal(wins.find((r) => r.status === 'rejected').reason.status, 409);
    await assert.rejects(join('Third'), status(409));
    const admitted =
      (await c.session(first, 'admission')).status === 'admitted' ? first : second;
    const view = await c.read(admitted);
    assert.equal(view.people.length, 2);
    assert.ok(!('waiting' in view));
    for (const secret of [h.hostKey, inv.key, admitted.key, second.key])
      assert.ok(!JSON.stringify(view).includes(secret));
    for (const op of ['close', 'admit', 'decline', 'remove-guest'])
      await assert.rejects(c.session(admitted, op, { target: view.self.id }), status(403));
    assert.equal(
      (
        await fetch(base + '/api/rooms/' + h.id, {
          method: 'DELETE',
          headers: { Authorization: 'Bearer ' + admitted.key },
        })
      ).status,
      403,
    );
    await c.session(h, 'remove-guest', { target: view.self.id });
    await assert.rejects(c.read(admitted), status(404));
    assert.ok(await join('Third'));
    await c.close(h);
    await assert.rejects(c.session(g, 'admission'), status(404));
  });
});

test('pending, chat, and provider metadata do not move the playhead or change its revision', async () => {
  let t = 10000;
  const r = new Rooms({
      now: () => t,
      lead: 750,
      lookupTitle: async () => 'Title before Add',
    }),
    h = r.create('Raj', 2);
  for (const n of [0, 9, 1.2, '2']) assert.throws(() => r.create('Raj', n), status(422));
  const g = r.request(h.id, h.inviteKey, 'June');
  r.decide(h.id, h.key, r.snapshot(h.id, h.key).waiting[0].id, true);
  const args = [h.id, g.key],
    url = 'https://youtu.be/abcdefghijk';
  assert.deepEqual(await r.title(...args, url), {
    url: 'https://www.youtube.com/watch?v=abcdefghijk',
    title: 'Title before Add',
  });
  assert.equal(r.snapshot(...args).state.queue.length, 0);
  await r.apply(...args, 0, { kind: 'add', url });
  const play = await r.apply(...args, 1, { kind: 'play' });
  assert.equal(play.state.timeline.stamp, t + 750);
  t += 4750;
  const aligned = await r.apply(...args, 2, { kind: 'align' });
  assert.equal(aligned.state.timeline.seconds, 4);
  assert.equal(aligned.state.timeline.stamp, t + 750);
  for (let i = 0; i < 105; i++) {
    t += 1001;
    const snap = r.chat(...args, '<img> note ' + i);
    assert.deepEqual(snap.state.timeline, aligned.state.timeline);
    assert.equal(snap.revision, aligned.revision);
  }
  const { messages } = r.snapshot(h.id, h.key);
  assert.equal(messages.length, 100);
  assert.equal(messages[0].seq, 6);
  assert.equal(messages.at(-1).name, 'June');
  assert.equal(messages.at(-1).role, 'guest');
  assert.equal(messages.at(-1).text, '<img> note 104');
  assert.throws(() => r.chat(...args, ' '), status(422));
  assert.throws(() => r.chat(...args, 'x'.repeat(501)), status(422));
  assert.throws(() => r.chat(...args, 'rush'), status(429));
  const signal = new AbortController(),
    p = r.watch(...args, r.snapshot(...args).version, signal.signal);
  r.leave(...args);
  await assert.rejects(p, status(404));
});

test('a sync check is attributed to its seat, is write-once per cue, and cannot change transport', async () => {
  const rooms = new Rooms(),
    h = rooms.create(),
    args = [h.id, h.key];
  await rooms.apply(...args, 0, {
    kind: 'add',
    url: 'https://youtu.be/abcdefghijk',
    label: 'Our song',
  });
  const initial = await rooms.apply(...args, 1, { kind: 'align' }),
    survey = initial.state.timeline.survey;
  assert.throws(
    () => rooms.receipt(...args, { survey, phase: 'ready', driftMs: NaN }),
    (e) => e.status === 422,
  );
  assert.deepEqual(
    rooms.receipt(...args, { survey, phase: 'ready', driftMs: 10, sender: 'Other' }),
    { recorded: true },
  );
  assert.deepEqual(rooms.receipt(...args, { survey, phase: 'off' }), { recorded: false });
  const after = rooms.snapshot(...args);
  assert.equal(after.people[0].check.driftMs, 10);
  assert.equal(after.people[0].name, 'Host');
  assert.equal(after.revision, initial.revision);
  assert.deepEqual(after.state.timeline, initial.state.timeline);
  const changed = await rooms.apply(...args, 2, { kind: 'play' });
  assert.ok(!changed.people[0].check);
  assert.deepEqual(rooms.receipt(...args, { survey, phase: 'ready', driftMs: 0 }), {
    recorded: false,
  });
});

test('a long poll wakes on admission or chat and aborted watches release their slot', async () => {
  const r = new Rooms(),
    h = r.create(),
    args = [h.id, h.key],
    ctrl = new AbortController(),
    version = r.snapshot(...args).version;
  const wait = r.watch(...args, version, ctrl.signal);
  r.request(h.id, h.inviteKey, 'June');
  assert.equal((await wait).waiting.length, 1);
  const v = r.snapshot(...args).version;
  const first = r.watch(...args, v, ctrl.signal),
    second = r.watch(...args, v, ctrl.signal);
  await assert.rejects(r.watch(...args, v, ctrl.signal), status(429));
  ctrl.abort();
  assert.deepEqual(await Promise.all([first, second]), [null, null]);
  const third = r.watch(...args, v, new AbortController().signal);
  r.chat(...args, 'Still here');
  assert.equal((await third).messages.length, 1);
});

test('the calibrated monotonic clock rejects slow samples and eventually ages out stale offsets', () => {
  let t = 100;
  const c = roomClock(() => t);
  c.reset(5100);
  c.sample(100, 120, 5110);
  t = 120;
  assert.equal(c.now(), 5120);
  c.sample(120, 2520, 5120);
  t = 2520;
  assert.equal(c.now(), 7520);
  t = 50120;
  c.sample(50100, 50120, 59110);
  assert.equal(c.now(), 59120);
});
