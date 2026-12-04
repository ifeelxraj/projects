import test from 'node:test';
import assert from 'node:assert/strict';
import { serving } from './between_us_http_fixture.mjs';
import { site } from '../server/between_us_site.mjs';
import { deviceSite } from '../server/between_us_device_site.mjs';
const spaces = [
  'lantern-relay',
  'sidewalk-post',
  'counterpart-cafe',
  'common-hours',
  'halfway-home',
  'second-line',
];
test('bookmarked postcard paths reach real pages, but cannot open connections, submit forms or embed players', () =>
  serving(site, async (base) => {
    for (const slug of spaces) {
      const dir = await fetch(`${base}/${slug}?welcome=1`, { redirect: 'manual' });
      assert.equal(dir.status, 308);
      assert.equal(dir.headers.get('location'), `/${slug}/?welcome=1`);
      const r = await fetch(base + dir.headers.get('location'));
      assert.equal(r.status, 200);
      assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
      const directives = new Set(r.headers.get('content-security-policy').split('; '));
      for (const rule of [
        "script-src 'self'",
        "connect-src 'none'",
        "frame-src 'none'",
        "form-action 'none'",
        "base-uri 'none'",
      ])
        assert.ok(directives.has(rule), `${slug}: ${rule}`);
      assert.equal(r.headers.get('set-cookie'), null);
      assert.equal((await fetch(base + '/' + slug + '/README.md')).status, 404);
    }
  }));
test('a dedicated third-party player origin does not also expose the new partner activities or fixtures', () =>
  serving(deviceSite, async (base) => {
    for (const slug of spaces)
      assert.equal((await fetch(base + '/' + slug + '/')).status, 404);
    assert.equal(
      (await fetch(base + '/browser-tests/between_us_postcards.fixture.mjs')).status,
      404,
    );
  }));
