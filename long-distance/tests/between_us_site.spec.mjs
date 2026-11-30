import test from 'node:test';
import assert from 'node:assert/strict';
import { serving } from './between_us_http_fixture.mjs';
import { site } from '../server/between_us_site.mjs';
import { asset } from '../server/between_us_static.mjs';
import { json } from '../server/between_us_json.mjs';
import { body } from '../server/between_us_json.mjs';
import { app } from '../server/between_us_app.mjs';
import { playerOrigin } from '../server/between_us_player_host.mjs';
import { deviceSite } from '../server/between_us_device_site.mjs';

test('collection serves its welcome page', () =>
  serving(site, async (base) => {
    const res = await fetch(base);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /Between Us/);
  }));

test('only collection public assets are routable', () => {
  assert.equal(asset('/mixtape/?hello=1').name, 'mixtape/index.html');
  for (const path of [
    '/server/between_us_site.mjs',
    '/tests/x.mjs',
    '/README.md',
    '/../README.md',
    '/%2e%2e/x',
  ])
    assert.equal(asset(path), null);
});

test('HEAD advertises size without sending content; static writes are refused', () =>
  serving(site, async (base) => {
    const head = await fetch(base, { method: 'HEAD' });
    assert.ok(+head.headers.get('content-length') > 0);
    assert.equal(await head.text(), '');
    assert.equal(head.headers.get('referrer-policy'), 'no-referrer');
    assert.equal((await fetch(base, { method: 'PUT' })).status, 405);
  }));

test('the preview revalidates room HTML and modules instead of keeping an obsolete API client', () =>
  serving(site, async (base) => {
    for (const path of ['/mixtape/', '/mixtape/mixtape_client.mjs']) {
      const r = await fetch(base + path, { method: 'HEAD' });
      assert.equal(r.status, 200);
      assert.equal(r.headers.get('cache-control'), 'no-cache');
    }
  }));

test('room API responses are explicitly non-cacheable JSON', () =>
  serving(
    (q, s) => json(s, 201, { ok: true }),
    async (base) => {
      const r = await fetch(base);
      assert.equal(r.status, 201);
      assert.equal(r.headers.get('cache-control'), 'no-store');
      assert.deepEqual(await r.json(), { ok: true });
    },
  ));

test('room messages require an object and a bounded payload', () =>
  serving(
    async (q, s) => {
      try {
        json(s, 200, await body(q, 20));
      } catch (e) {
        json(s, e.status, { error: e.message });
      }
    },
    async (base) => {
      for (const [data, expect] of [
        ['{}', 200],
        ['[]', 400],
        ['{', 400],
        ['x'.repeat(30), 413],
      ]) {
        const r = await fetch(base, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: data,
        });
        assert.equal(r.status, expect);
      }
    },
  ));

test('health and unknown API routes never fall through to HTML', () =>
  serving(app(), async (base) => {
    assert.equal((await (await fetch(base + '/api/health')).json()).ok, true);
    assert.equal((await fetch(base + '/api/missing')).status, 404);
  }));

test('the player alone may identify the embedding origin; notebook pages never send referrers', () =>
  serving(site, async (base) => {
    assert.equal(
      (await fetch(base + '/mixtape/mixtape_device.html')).headers.get('referrer-policy'),
      'origin',
    );
    assert.equal(
      (await fetch(base + '/petal-diary/')).headers.get('referrer-policy'),
      'no-referrer',
    );
  }));
test('a host operator can isolate media on an explicit HTTPS origin, never a URL carrying data', () => {
  assert.equal(playerOrigin(), null);
  assert.equal(playerOrigin('https://player.example/'), 'https://player.example');
  for (const v of [
    'http://player.example',
    'https://a@player.example',
    'https://player.example/?token=1',
  ])
    assert.throws(() => playerOrigin(v));
});
test('private notebooks disallow network connections and frames; the room allows only its configured device', () =>
  serving(app(undefined, 'https://media.example'), async (base) => {
    const h = async (path) =>
      (await fetch(base + path)).headers.get('content-security-policy');
    assert.match(await h('/petal-diary/'), /connect-src 'none'/);
    assert.match(await h('/mixtape/'), /frame-src 'self' https:\/\/media.example/);
    assert.ok(!(await h('/open-when/')).includes('media.example'));
  }));
test('a dedicated device origin exposes provider assets but neither room endpoints nor journals', () =>
  serving(deviceSite, async (base) => {
    for (const path of ['/mixtape/mixtape_device.html', '/mixtape/mixtape_sync.mjs'])
      assert.equal((await fetch(base + path)).status, 200);
    for (const path of ['/api/rooms', '/mixtape/', '/petal-diary/', '/'])
      assert.equal((await fetch(base + path)).status, 404);
  }));
test('bookmarked directory names resolve with a slash so relative modules and invitations work', () =>
  serving(site, async (base) => {
    const r = await fetch(base + '/mixtape', { redirect: 'manual' });
    assert.equal(r.status, 308);
    assert.equal(r.headers.get('location'), '/mixtape/');
    assert.equal((await fetch(base + '/unlisted')).status, 404);
  }));
