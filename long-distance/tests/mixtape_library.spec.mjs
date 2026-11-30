import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { serving } from './between_us_http_fixture.mjs';
import { app } from '../server/between_us_app.mjs';
import { Rooms } from '../server/mixtape_rooms.mjs';
import { roomApi } from '../server/mixtape_api.mjs';
import { PlaylistLibrary } from '../server/mixtape_library.mjs';
import { RoomClient } from '../mixtape/mixtape_client.mjs';
import { parsePlaylist } from '../mixtape/mixtape_playlist.mjs';
import { playlistFile } from '../mixtape/mixtape_playlist_file.mjs';
import {
  libraryProvider,
  playlistId,
  ytList,
} from '../browser-tests/mixtape_library.fixture.mjs';

const yt = 'https://music.youtube.com/playlist?list=' + ytList,
  spotify = 'https://open.spotify.com/playlist/' + playlistId;
function fixture(run, opts = {}) {
  let handler,
    now = 10000;
  const time = () => now,
    calls = [];
  return serving(
    (req, res) => handler(req, res),
    async (base) => {
      const lib = new PlaylistLibrary({
        send: async (url, options) => {
          calls.push({ url: new URL(url), options });
          return (opts.send || libraryProvider)(url, options);
        },
        clientId: 'client',
        redirect: base + '/api/spotify/callback',
        youtubeKey: 'fixture-key',
        now: time,
        ...opts.config,
      });
      const rooms = new Rooms({ now: time, lookupTitle: async () => 'Our song' });
      handler = app(roomApi(rooms, undefined, lib));
      const c = new RoomClient((u, o) =>
          fetch(base + u, { ...o, headers: { ...o.headers, Origin: base } }),
        ),
        h = await c.create('Host', 1);
      return run({
        c,
        h,
        base,
        rooms,
        calls,
        advance: (n) => (now += n),
        lib: (a, cmd, fields) => c.session(a, 'library', { cmd, ...fields }),
      });
    },
  );
}
async function guest(c, h) {
  const g = await c.session({ id: h.id, key: h.inviteKey }, 'request', { name: 'June' });
  await c.session(h, 'admit', { target: (await c.read(h)).waiting[0].id });
  return g;
}
async function begin(base, h, origin = base) {
  const r = await fetch(base + '/api/rooms/' + h.id + '/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ op: 'library', key: h.key ?? h.hostKey, cmd: 'connect' }),
  });
  return { status: r.status, cookie: r.headers.get('set-cookie'), out: await r.json() };
}
function callback(
  base,
  auth,
  state,
  code = 'fictional-code',
  cookie = auth.cookie.split(';')[0],
) {
  const u = new URL('/api/spotify/callback', base);
  u.search = new URLSearchParams({ code, state });
  return fetch(u, { headers: { Cookie: cookie }, redirect: 'manual' });
}
test('playlist parser and local exports select only valid provider IDs in the original order', async () => {
  assert.deepEqual(parsePlaylist(yt + '&tracking=discard'), {
    provider: 'youtube',
    id: ytList,
  });
  assert.deepEqual(parsePlaylist(spotify.replace('/playlist', '/intl-en/playlist')), {
    provider: 'spotify',
    id: playlistId,
  });
  for (const url of [
    'http://www.youtube.com/playlist?list=' + ytList,
    spotify.replace('open.spotify.com', 'open.spotify.com.example'),
    yt.replace('/playlist', '/redirect'),
    spotify + '/more',
    yt.replace('https://', 'https://user@'),
  ])
    assert.throws(() => parsePlaylist(url));
  const csv = await playlistFile(
    new File(
      [
        '\uFEFFVideo ID,Playlist Video Creation Timestamp\r\nabcdefghijk,2025\r\nlmnopqrstuv,2026',
      ],
      'one.csv',
    ),
  );
  assert.equal(csv[0].links.length, 2);
  assert.ok(csv[0].links[1].endsWith('lmnopqrstuv'));
  const [p] = await playlistFile(
    new File(
      [
        JSON.stringify({
          playlists: [
            {
              name: 'Our list',
              items: [
                { track: { trackUri: 'spotify:track:' + playlistId } },
                { episode: {} },
                { track: { trackUri: 'file:ignored' } },
              ],
            },
          ],
        }),
      ],
      'Playlist1.json',
    ),
  );
  assert.deepEqual(p, {
    name: 'Our list',
    links: ['https://open.spotify.com/track/' + playlistId],
  });
  await assert.rejects(playlistFile(new File(['abc'], 'bad.csv')));
  await assert.rejects(playlistFile({ size: 3000000 }));
});

test('YouTube paginates on a fixed endpoint, previews privately and commits atomically by seat/revision', () =>
  fixture(async ({ c, h, lib, calls, advance }) => {
    const g = await guest(c, h);
    const d = await lib(g, 'preview', { url: yt + '&si=do-not-forward' });
    assert.deepEqual(
      d.tracks.map((t) => t.label),
      ['Our first summer', 'Our late train'],
    );
    assert.equal(d.summary.skipped, 1);
    assert.equal(calls.length, 2);
    for (const { url, options } of calls) {
      assert.equal(url.origin, 'https://www.googleapis.com');
      assert.equal(options.redirect, 'error');
      assert.ok(!url.href.includes('do-not-forward'));
      assert.ok(!url.href.includes('fixture-key'));
    }
    const before = await c.read(h);
    assert.deepEqual(before.state.queue, []);
    assert.ok(!JSON.stringify(before).includes(d.draftId));
    await assert.rejects(
      c.session(h, 'import', { draftId: d.draftId, revision: 0 }),
      (e) => e.status === 409,
    );
    await c.edit(h, 0, { kind: 'dedicate', text: 'For June' });
    await assert.rejects(
      c.session(g, 'import', { draftId: d.draftId, revision: 0 }),
      (e) => e.status === 409,
    );
    const added = await c.session(g, 'import', { draftId: d.draftId, revision: 1 });
    assert.equal(added.revision, 2);
    assert.equal(added.state.queue[0].key, added.state.current);
    assert.equal(added.state.timeline.playing, false);
    await assert.rejects(
      c.session(g, 'import', { draftId: d.draftId, revision: 2 }),
      (e) => e.status === 409,
    );
    const links = await lib(h, 'links', {
      links: ['https://youtu.be/abcdefghijk', spotify.replace('playlist/', 'track/')],
    });
    assert.equal(links.tracks[1].label, 'Our song');
    advance(300001);
    await assert.rejects(
      c.session(h, 'import', { draftId: links.draftId, revision: 2 }),
      (e) => e.status === 409,
    );
  }));

test('Spotify PKCE binds callback to the browser and active seat; private library and tokens never enter snapshots', () =>
  fixture(async ({ c, h, base, calls, lib }) => {
    const g = await guest(c, h);
    assert.equal((await begin(base, h, 'https://unregistered.example')).status, 422);
    const flow = await begin(base, h);
    assert.match(flow.cookie, /HttpOnly; SameSite=Lax/);
    const params = new URL(flow.out.authorize).searchParams,
      state = params.get('state');
    assert.equal(params.get('redirect_uri'), base + '/api/spotify/callback');
    assert.equal(params.get('code_challenge_method'), 'S256');
    assert.equal(params.get('scope'), 'playlist-read-private playlist-read-collaborative');
    assert.equal((await callback(base, flow, 'wrong')).status, 400);
    assert.equal(
      (await callback(base, flow, state, 'fictional-code', 'wrong=browser')).status,
      400,
    );
    assert.equal(calls.length, 0);
    const ok = await callback(base, flow, state);
    assert.equal(ok.status, 303);
    assert.equal(ok.headers.get('location'), '/mixtape/spotify-return.html#connected');
    assert.equal((await callback(base, flow, state)).status, 400);
    const exchange = calls[0];
    assert.equal(exchange.url.href, 'https://accounts.spotify.com/api/token');
    assert.equal(
      createHash('sha256')
        .update(exchange.options.body.get('code_verifier'))
        .digest('base64url'),
      params.get('code_challenge'),
    );
    assert.equal((await lib(h, 'status')).connected, true);
    assert.equal((await lib(g, 'status')).connected, false);
    await assert.rejects(lib(g, 'playlists'), (e) => e.status === 401);
    assert.equal((await lib(h, 'playlists')).items[0].name, 'Songs I saved for you');
    const d = await lib(h, 'preview', { url: spotify });
    assert.deepEqual(
      d.tracks.map((t) => t.label),
      ['Side One', 'Track Two'],
    );
    assert.equal(d.summary.skipped, 2);
    for (const { url, options } of calls.slice(1)) {
      assert.equal(url.hostname, 'api.spotify.com');
      assert.ok(!url.href.includes('fictional-access'));
      assert.equal(options.redirect, 'error');
    }
    const shared = JSON.stringify(await c.read(g));
    for (const secret of [
      'Songs I saved for you',
      'Side One',
      'fictional-access',
      state,
      params.get('code_challenge'),
    ])
      assert.ok(!shared.includes(secret));
    await lib(h, 'disconnect');
    await assert.rejects(lib(h, 'preview', { url: spotify }), (e) => e.status === 401);
    await assert.rejects(
      c.session(h, 'import', { revision: 0, draftId: d.draftId }),
      (e) => e.status === 409,
    );
    const later = await begin(base, g),
      st = new URL(later.out.authorize).searchParams.get('state');
    await c.session(g, 'leave');
    assert.equal((await callback(base, later, st)).status, 400);
  }));

test('OAuth cancellation, expiry and missing settings leave the room usable without accounts', async () => {
  await fixture(async ({ base, h, c, lib, advance, calls }) => {
    const auth = await begin(base, h),
      state = new URL(auth.out.authorize).searchParams.get('state');
    const cancel = await fetch(
      base + '/api/spotify/callback?error=access_denied&state=' + state,
      { headers: { Cookie: auth.cookie.split(';')[0] }, redirect: 'manual' },
    );
    assert.equal(cancel.headers.get('location'), '/mixtape/spotify-return.html#cancelled');
    const other = await begin(base, h);
    advance(300001);
    assert.equal(
      (await callback(base, other, new URL(other.out.authorize).searchParams.get('state')))
        .status,
      400,
    );
    assert.equal(calls.length, 0);
    assert.equal((await lib(h, 'status')).connected, false);
    assert.equal((await c.read(h)).revision, 0);
  });
  await fixture(
    async ({ lib, h, c }) => {
      assert.deepEqual(await lib(h, 'status'), {
        spotify: false,
        youtube: false,
        connected: false,
      });
      await assert.rejects(lib(h, 'preview', { url: yt }), (e) => e.status === 503);
      await assert.rejects(lib(h, 'connect'), (e) => e.status === 503);
      const d = await lib(h, 'links', { links: ['https://youtu.be/abcdefghijk'] });
      assert.equal(
        (await c.session(h, 'import', { revision: 0, draftId: d.draftId })).state.queue[0]
          .label,
        'Our song',
      );
    },
    {
      config: {
        clientId: null,
        youtubeKey: null,
        redirect: 'http://public.example/api/spotify/callback',
      },
    },
  );
});

test('capacity, invalid tracks and provider failures never partially populate the queue', async () => {
  await fixture(async ({ c, h, lib, rooms, calls }) => {
    for (let i = 0; i < 29; i++)
      await rooms.apply(h.id, h.hostKey, i, {
        kind: 'add',
        url: 'https://youtu.be/abcdefghijk',
        label: 'Ours',
      });
    const d = await lib(h, 'preview', { url: yt });
    assert.equal(d.tracks.length, 1);
    assert.equal(d.summary.more, true);
    assert.equal(calls.length, 1);
    await c.session(h, 'import', { revision: 29, draftId: d.draftId });
    await assert.rejects(lib(h, 'preview', { url: yt }), (e) => e.status === 409);
    assert.equal(calls.length, 1);
  });
  for (const [send, status] of [
    [() => new Response(null, { status: 429 }), 429],
    [() => new Response('x'.repeat(520000)), 502],
    [
      () => {
        throw Error('offline');
      },
      502,
    ],
  ])
    await fixture(
      async ({ c, h, lib }) => {
        await assert.rejects(lib(h, 'preview', { url: yt }), (e) => e.status === status);
        await assert.rejects(
          lib(h, 'links', { links: ['https://example.com/file'] }),
          (e) => e.status === 422,
        );
        assert.equal((await c.read(h)).revision, 0);
      },
      { send },
    );
});

test('releasing a guest during a slow playlist page stops pagination and discards the preview', async () => {
  let started,
    release,
    calls = 0;
  const hold = new Promise((r) => (release = r)),
    reading = new Promise((r) => (started = r));
  await fixture(
    async ({ c, h, lib }) => {
      const g = await guest(c, h);
      const operation = lib(g, 'preview', { url: yt });
      await reading;
      const view = await c.read(g);
      await c.session(h, 'remove-guest', { target: view.self.id });
      release();
      await assert.rejects(operation, (e) => e.status === 404);
      assert.equal(calls, 1);
      assert.equal((await c.read(h)).state.queue.length, 0);
    },
    {
      send: async (u, o) => {
        calls++;
        started();
        await hold;
        return libraryProvider(u, o);
      },
    },
  );
});
