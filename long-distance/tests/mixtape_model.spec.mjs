import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTrack } from '../mixtape/mixtape_track.mjs';
import { trackEntry } from '../mixtape/mixtape_track.mjs';
import { playback, position } from '../mixtape/mixtape_timeline.mjs';
import { change, emptyRoom } from '../mixtape/mixtape_queue.mjs';
import { inviteFrom, inviteUrl, pastedInvite } from '../mixtape/mixtape_invites.mjs';
import { RoomClient } from '../mixtape/mixtape_client.mjs';
import { clockOffset, timecode, readTime } from '../mixtape/mixtape_timeline.mjs';
import { polling } from '../mixtape/mixtape_poll.mjs';
import { youtubeControls } from '../mixtape/mixtape_youtube.mjs';
import { spotifyControls } from '../mixtape/mixtape_spotify.mjs';
import { corrections } from '../mixtape/mixtape_sync.mjs';
import { keepsake } from '../mixtape/mixtape_keepsake.mjs';
import { publicSong, publicClock } from '../mixtape/mixtape_wire.mjs';

const id = 'abcdefghijk',
  url = 'https://youtu.be/' + id;
test('YouTube watch, share and shorts links canonicalize without trackers', () => {
  for (const link of [
    url + '?si=extra',
    'https://m.youtube.com/watch?v=' + id,
    'https://youtube.com/shorts/' + id,
  ])
    assert.deepEqual(parseTrack(link), {
      provider: 'youtube',
      id,
      url: 'https://www.youtube.com/watch?v=' + id,
    });
});

test('Spotify track URLs drop language and tracking parameters; albums are not tracks', () => {
  const id = 'a'.repeat(22);
  assert.equal(
    parseTrack('https://open.spotify.com/intl-de/track/' + id + '?si=z').url,
    'https://open.spotify.com/track/' + id,
  );
  assert.throws(() => parseTrack('https://open.spotify.com/album/' + id));
});

test('media references cannot point players at arbitrary external sites', () => {
  for (const s of [
    'http://youtu.be/' + id,
    'https://youtu.be.example.org/' + id,
    'https://person@youtu.be/' + id,
    'https://youtu.be:444/' + id,
    'https://youtu.be/short',
    'https://example.com/watch?v=' + id,
  ])
    assert.throws(() => parseTrack(s));
});

test('partners can label a song; repeated songs retain distinct queue identities', () => {
  const a = trackEntry(url, ' our song '),
    b = trackEntry(url);
  assert.equal(a.label, 'our song');
  assert.notEqual(a.key, b.key);
  assert.equal(b.label, 'YouTube song');
  assert.throws(() => trackEntry(url, 'x'.repeat(81)));
});

test('room position advances only while playing and survives a paused seek', () => {
  let x = { seconds: 3, stamp: 0, playing: false };
  x = playback(x, 'play', null, 2000);
  assert.equal(position(x, 5500), 6.5);
  x = playback(x, 'pause', null, 5500);
  assert.equal(position(x, 9000), 6.5);
  assert.equal(playback(x, 'seek', 1, 9000).seconds, 1);
  assert.throws(() => playback(x, 'seek', -2, 0));
});

const addSong = (r) => change(r, { kind: 'add', url }, 0);
test('first song becomes current and a failed change leaves the prior mix untouched', () => {
  const r = emptyRoom(0);
  assert.throws(() => change(r, { kind: 'play' }, 1));
  const q = addSong(r);
  assert.equal(q.current, q.queue[0].key);
  assert.equal(r.queue.length, 0);
  let full = q;
  while (full.queue.length < 30) full = addSong(full);
  assert.throws(() => addSong(full));
});

test('selecting another song resets the timeline without reordering the mix', () => {
  const r = addSong(addSong(emptyRoom(1))),
    next = change(r, { kind: 'select', key: r.queue[1].key }, 99);
  assert.equal(next.current, r.queue[1].key);
  assert.deepEqual(next.timeline, { seconds: 0, stamp: 99, playing: false });
  assert.throws(() => change(r, { kind: 'select', key: 'missing' }, 1));
});

test('removing the active song picks its successor and emptying the room pauses', () => {
  let r = addSong(addSong(emptyRoom(1)));
  r = change(r, { kind: 'remove', key: r.current }, 5);
  assert.equal(r.current, r.queue[0].key);
  r = change(r, { kind: 'remove', key: r.current }, 6);
  assert.equal(r.current, null);
  assert.equal(r.timeline.playing, false);
});

test('reordering preserves both active identity and playhead', () => {
  const r = addSong(addSong(emptyRoom(0))),
    next = change(r, { kind: 'move', key: r.current, by: 1 }, 8);
  assert.equal(next.queue[1].key, r.current);
  assert.equal(next.current, r.current);
  assert.deepEqual(next.timeline, r.timeline);
  assert.throws(() => change(r, { kind: 'move', key: r.current, by: -1 }, 0));
});

test('room dedications are replaceable and bounded', () => {
  const r = change(emptyRoom(0), { kind: 'dedicate', text: ' for you ♥ ' }, 1);
  assert.equal(r.dedication, 'for you ♥');
  assert.throws(() => change(r, { kind: 'dedicate', text: 'x'.repeat(161) }, 2));
});

test('invitations remain on this origin and contain both random parts', () => {
  const a = { id: 'a'.repeat(12), key: 'b'.repeat(32) },
    base = 'https://example.org/mixtape/',
    link = inviteUrl(base, a);
  assert.deepEqual(pastedInvite(link, base), a);
  assert.deepEqual(inviteFrom(new URL(link).hash), a);
  assert.throws(() => pastedInvite(link, 'https://other.example/mixtape/'));
  assert.equal(inviteFrom('#room=bad'), null);
});

test('index.html and directory invitations interoperate without copying preview query parameters', () => {
  const a = { id: 'a'.repeat(12), key: 'b'.repeat(32) },
    base = 'https://preview.example/mixtape/index.html?view=embedded',
    link = inviteUrl(base, a);
  const url = new URL(link);
  assert.equal(url.pathname, '/mixtape/');
  assert.equal(url.search, '');
  for (const path of ['/mixtape', '/mixtape/', '/mixtape/index.html']) {
    url.pathname = path;
    assert.deepEqual(pastedInvite(url.href, base), a);
  }
  assert.throws(() => pastedInvite(link, 'https://preview.example/date-night/'));
  assert.throws(
    () => pastedInvite('https://preview.example/mixtape/', base),
    /Copy invitation/,
  );
});

test('browser room commands use same-origin, non-redirecting JSON POSTs; no key in request URLs or headers', async () => {
  const calls = [],
    a = { id: 'a'.repeat(12), key: 'b'.repeat(32) },
    c = new RoomClient(async (url, opts) => {
      calls.push({ url, opts });
      return Response.json({ error: 'changed' }, { status: 409 });
    });
  for (const send of [
    () => c.create(),
    () => c.read(a),
    () => c.edit(a, 0, { kind: 'play' }),
    () => c.close(a),
  ])
    await assert.rejects(send, (e) => e.status === 409);
  for (const { url, opts } of calls) {
    assert.ok(!url.includes(a.key));
    assert.deepEqual(opts.headers, { 'Content-Type': 'application/json' });
    assert.equal(opts.method, 'POST');
    assert.equal(opts.mode, 'same-origin');
    assert.equal(opts.redirect, 'error');
    assert.equal(opts.cache, 'no-store');
    assert.equal(opts.referrerPolicy, 'no-referrer');
  }
  assert.equal(calls[0].url, '/api/rooms');
  assert.deepEqual(JSON.parse(calls[0].opts.body), { listener: c.visitor });
  const cmds = calls.slice(1).map(({ url, opts }) => {
    assert.equal(url, '/api/rooms/' + a.id + '/session');
    return JSON.parse(opts.body);
  });
  assert.deepEqual(
    cmds.map((m) => m.op),
    ['read', 'edit', 'close'],
  );
  assert.ok(cmds.every((m) => m.key === a.key));
  assert.equal(cmds[0].listener, c.visitor);
  assert.deepEqual(cmds[1].action, { kind: 'play' });
  assert.equal(cmds[1].revision, 0);
});

test('playhead estimates correct for round trip and format minute boundaries', () => {
  assert.equal(clockOffset(100, 300, 1200), 1000);
  assert.equal(timecode(60.8), '1:00');
  assert.equal(readTime('1:03'), 63);
  assert.throws(() => readTime('1:60'));
});

test('polling backs off on failure and never schedules again after stop', async () => {
  let job,
    ms,
    tries = 0;
  const stop = polling(
    async () => {
      if (!tries++) throw Error('network');
    },
    {
      delay: 10,
      schedule: (fn, d) => {
        job = fn;
        ms = d;
        return 1;
      },
      cancel: () => {},
    },
  );
  await job();
  assert.equal(ms, 20);
  await job();
  assert.equal(ms, 10);
  stop();
  await job();
  assert.equal(tries, 2);
});

test('YouTube adapter seeks in seconds and recognizes actual play state', () => {
  let moved;
  const a = youtubeControls({
    getCurrentTime: () => 5,
    getPlayerState: () => 1,
    seekTo: (s, jump) => (moved = [s, jump]),
  });
  assert.equal(a.seconds(), 5);
  assert.ok(a.playing());
  a.seek(20);
  assert.deepEqual(moved, [20, true]);
});

test('Spotify event milliseconds normalize to seconds and pause stops extrapolation', () => {
  let event,
    t = 1000;
  const a = spotifyControls({ addListener: (name, fn) => (event = fn) }, () => t);
  event({ data: { position: 5000, isPaused: false } });
  t += 1000;
  assert.equal(a.seconds(), 6);
  event({ data: { position: 6100, isPaused: true } });
  t += 2000;
  assert.equal(a.seconds(), 6.1);
  assert.equal(a.playing(), false);
});

test('synchronizer tolerates small drift and seeks before starting a late joiner', () => {
  const t = { seconds: 8, playing: true, stamp: 1000 };
  assert.deepEqual(corrections(t, 2000, { seconds: 8, playing: true }), []);
  assert.deepEqual(corrections(t, 3000, { seconds: 1, playing: false }), [
    ['seek', 10],
    ['play'],
  ]);
  assert.deepEqual(
    corrections({ ...t, playing: false }, 3000, { seconds: 20, playing: true }),
    [['pause'], ['seek', 8]],
  );
});

test('a room heart carries only a timestamp, never alters the shared song', () => {
  const r = addSong(emptyRoom(0)),
    next = change(r, { kind: 'heart' }, 800);
  assert.equal(next.heartAt, 800);
  assert.equal(next.timeline, r.timeline);
  assert.equal(next.current, r.current);
});

test('playlist keepsake contains public links but no private room invitation', () => {
  const text = keepsake({ ...addSong(emptyRoom(0)), key: 'private-info' });
  assert.match(text, /youtube.com/);
  assert.ok(!text.includes('private-info'));
});

test('the player wire omits invitation keys, dedications, labels and all notebook fields', () => {
  const s = trackEntry(url, 'private label', 'queue-id');
  assert.deepEqual(publicSong({ ...s, invite: 'secret' }), {
    provider: 'youtube',
    id,
    key: 'queue-id',
  });
  assert.deepEqual(publicClock({ playing: true, stamp: 1, seconds: 2, key: 'secret' }), {
    playing: true,
    stamp: 1,
    seconds: 2,
  });
  assert.throws(() => publicSong({ provider: 'unknown' }));
});

test('next and previous move both seats to the adjacent song and preserve playing/paused intent', () => {
  const two = addSong(addSong(emptyRoom(0)));
  assert.throws(() => change(two, { kind: 'skip', by: -1 }, 100));
  const playing = change(two, { kind: 'play' }, 100),
    next = change(playing, { kind: 'skip', by: 1 }, 8000);
  assert.equal(next.current, two.queue[1].key);
  assert.deepEqual(next.timeline, { seconds: 0, stamp: 8000, playing: true });
  assert.throws(() => change(next, { kind: 'skip', by: 1 }, 8001));
  const back = change(
    change(next, { kind: 'pause' }, 8500),
    { kind: 'skip', by: -1 },
    9000,
  );
  assert.equal(back.current, two.current);
  assert.equal(back.timeline.playing, false);
  assert.equal(back.timeline.seconds, 0);
});

test('a listener can name a fallback entry without changing the selected track or playhead', () => {
  const r = change(addSong(emptyRoom(0)), { kind: 'play' }, 100),
    action = { kind: 'rename', key: r.current, label: '  Our Sunday song  ' },
    next = change(r, action, 200);
  assert.equal(next.queue[0].label, 'Our Sunday song');
  assert.equal(next.current, r.current);
  assert.deepEqual(next.timeline, r.timeline);
  for (const label of ['', 'x'.repeat(81), false])
    assert.throws(() => change(r, { ...action, label }, 100));
  assert.throws(() => change(r, { ...action, key: 'missing' }, 100));
});
