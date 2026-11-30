import test from 'node:test';
import assert from 'node:assert/strict';
import { titleLookup } from '../server/mixtape_titles.mjs';
import { Rooms } from '../server/mixtape_rooms.mjs';
import { roomApi } from '../server/mixtape_api.mjs';
import { app } from '../server/between_us_app.mjs';
import { serving } from './between_us_http_fixture.mjs';
import { RoomClient } from '../mixtape/mixtape_client.mjs';

const youtube = 'https://youtu.be/abcdefghijk',
  spotify = 'https://open.spotify.com/track/' + 'a'.repeat(22);
test('title lookup sends only a canonical public song to a fixed oEmbed endpoint and returns bounded plain text', async () => {
  const calls = [],
    lookup = titleLookup(async (url, opts) => {
      calls.push({ url, opts });
      return Response.json({ title: '  One\n&\tOnly  ', html: 'unused provider HTML' });
    });
  assert.equal(await lookup(youtube + '?si=tracking#unrelated'), 'One & Only');
  assert.equal(await lookup(spotify + '?si=tracking'), 'One & Only');
  assert.deepEqual(
    calls.map((x) => x.url.origin + x.url.pathname),
    ['https://www.youtube.com/oembed', 'https://open.spotify.com/oembed'],
  );
  assert.deepEqual(
    calls.map((x) => x.url.searchParams.get('url')),
    ['https://www.youtube.com/watch?v=abcdefghijk', spotify],
  );
  for (const { opts, url } of calls) {
    assert.equal(opts.redirect, 'error');
    assert.equal(opts.credentials, 'omit');
    assert.deepEqual(opts.headers, { Accept: 'application/json' });
    assert.ok(opts.signal instanceof AbortSignal);
    assert.ok(!url.href.includes('tracking'));
  }
  assert.equal(await lookup('https://music.youtube.com/watch?v=abcdefghijk'), 'One & Only');
  await assert.rejects(lookup('https://example.org/'));
  assert.equal(calls.length, 2);
  assert.equal(
    (await titleLookup(async () => Response.json({ title: 'x'.repeat(500) }))(youtube))
      .length,
    160,
  );
});

test('provider errors, empty or oversize metadata never make a link unqueueable', async () => {
  for (const response of [
    () => {
      throw Error('offline');
    },
    () => new Response(null, { status: 302 }),
    () => new Response('not JSON'),
    () => Response.json({ title: '\t  ' }),
    () => Response.json({ title: youtube }),
    () => Response.json({ html: 'no title' }),
    () => Response.json({ title: 'y', junk: 'x'.repeat(33000) }),
  ]) {
    const rooms = new Rooms({ lookupTitle: titleLookup(response) }),
      { id, key } = rooms.create();
    const { state } = await rooms.apply(id, key, 0, { kind: 'add', url: youtube });
    assert.equal(state.queue[0].label, 'YouTube song');
    assert.equal(state.queue[0].titleUnavailable, true);
  }
});

test('parallel and repeated lookups share public metadata only', async () => {
  let finish,
    calls = 0;
  const wait = new Promise((r) => (finish = r)),
    lookup = titleLookup(async () => {
      calls++;
      await wait;
      return Response.json({ title: 'Side A' });
    });
  const a = lookup(youtube),
    b = lookup(youtube + '?t=40');
  assert.equal(calls, 1);
  finish();
  assert.deepEqual(await Promise.all([a, b]), ['Side A', 'Side A']);
  assert.equal(await lookup(youtube), 'Side A');
  assert.equal(calls, 1);
});

test('only an authorized, valid and current add looks up the title; custom names take precedence', () => {
  const seen = [],
    rooms = new Rooms({
      lookupTitle: async (u) => {
        seen.push(u);
        return 'Real song name';
      },
    });
  return serving(app(roomApi(rooms)), async (base) => {
    const c = new RoomClient((p, opts) => fetch(base + p, opts)),
      a = await c.create();
    const add = (invite, rev, url, label) =>
      c.edit(invite, rev, { kind: 'add', url, label });
    await assert.rejects(add({ ...a, key: 'wrong' }, 0, youtube), (e) => e.status === 404);
    await assert.rejects(add(a, 99, youtube), (e) => e.status === 409);
    await assert.rejects(add(a, 0, 'https://example.org/'), (e) => e.status === 422);
    const custom = await add(a, 0, spotify, 'Our favourite');
    assert.equal(custom.state.queue[0].label, 'Our favourite');
    assert.equal(seen.length, 0);
    await add(a, 1, youtube);
    assert.equal((await c.read(a)).state.queue[1].label, 'Real song name');
    assert.deepEqual(seen, ['https://www.youtube.com/watch?v=abcdefghijk']);
  });
});

test('slow title replies cannot resurrect closed rooms or overwrite a partner edit', async () => {
  for (const close of [true, false]) {
    let resolve;
    const rooms = new Rooms({ lookupTitle: () => new Promise((r) => (resolve = r)) }),
      { id, key } = rooms.create();
    const adding = rooms.apply(id, key, 0, { kind: 'add', url: youtube });
    if (close) rooms.close(id, key);
    else await rooms.apply(id, key, 0, { kind: 'dedicate', text: 'Keep this' });
    resolve('Too late');
    await assert.rejects(adding, (e) => e.status === (close ? 404 : 409));
    if (!close) {
      const r = rooms.snapshot(id, key);
      assert.equal(r.state.dedication, 'Keep this');
      assert.equal(r.state.queue.length, 0);
    }
  }
});

test('saturated metadata lookups fall back instead of starting unbounded fetches', async () => {
  let resolve,
    count = 0;
  const gate = new Promise((r) => (resolve = r)),
    lookup = titleLookup(async () => {
      count++;
      await gate;
      return Response.json({ title: 'Shared' });
    });
  const flights = Array.from({ length: 8 }, (_, i) =>
    lookup('https://youtu.be/' + String(i).padStart(11, 'a')),
  );
  assert.equal(await lookup(youtube), null);
  assert.equal(count, 8);
  resolve();
  await Promise.all(flights);
  assert.equal(await lookup(youtube), 'Shared');
});
