import test from 'node:test';
import assert from 'node:assert/strict';
import { spaces } from '../shared/between_us_spaces.mjs';
import { serving } from './between_us_http_fixture.mjs';
import { site } from '../server/between_us_site.mjs';

test('every discovered space, illustration and transitive first-party browser import is served', () =>
  serving(site, async (base) => {
    const todo = [
        '/',
        ...spaces.flatMap((s) => [`/${s.slug}/`, `/${s.slug}/${s.art}`]),
        '/mixtape/mixtape_device.html',
      ],
      done = new Set();
    while (todo.length) {
      const path = todo.pop();
      if (done.has(path)) continue;
      done.add(path);
      const res = await fetch(base + path);
      assert.equal(res.status, 200, path);
      const text = await res.text(),
        type = res.headers.get('content-type');
      const refs = type.startsWith('text/html')
        ? [...text.matchAll(/(?:src|href)="([^"#][^"#]*)"/g)].map((m) => m[1])
        : type.startsWith('text/javascript')
          ? [...text.matchAll(/from\s*['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => m[1])
          : [];
      for (const ref of refs) {
        const u = new URL(ref, base + path);
        if (u.origin === base) todo.push(u.pathname);
      }
    }
    const slugs = new Set(spaces.map((s) => s.slug));
    assert.equal(slugs.size, spaces.length);
    const welcome = await (await fetch(base + '/')).text();
    for (const slug of [
      'mixtape',
      'petal-diary',
      'red-letter-days',
      'pocket-album',
      'open-when',
      'date-night',
    ])
      assert.ok(slugs.has(slug));
    for (const slug of slugs)
      assert.ok(
        welcome.includes(`href="${slug}/"`),
        `No offline navigation link for ${slug}`,
      );
    assert.ok(done.has('/shared/between_us_calendar.mjs'));
  }));

test('the script-free tonight guide points at four different working activities', () =>
  serving(site, async (base) => {
    const html = await (await fetch(base)).text(),
      guide = html.match(/<nav class="tonight"[\s\S]*?<\/nav>/)?.[0];
    assert.ok(guide);
    const links = [...guide.matchAll(/href="([^"#]+)"/g)].map((m) => m[1]);
    assert.deepEqual(
      new Set(links),
      new Set(['lantern-relay/', 'sidewalk-post/', 'counterpart-cafe/', 'common-hours/']),
    );
    for (const link of links) assert.equal((await fetch(new URL(link, base))).status, 200);
  }));
