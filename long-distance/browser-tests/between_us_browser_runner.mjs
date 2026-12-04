import { failureLocation } from './between_us_failure_location.mjs';
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readdir } from 'node:fs/promises';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { deviceSite } from '../server/between_us_device_site.mjs';
import { app } from '../server/between_us_app.mjs';
import { roomApi } from '../server/mixtape_api.mjs';
import { Rooms } from '../server/mixtape_rooms.mjs';
import { titleLookup } from '../server/mixtape_titles.mjs';
import { PlaylistLibrary } from '../server/mixtape_library.mjs';
import { libraryProvider } from './mixtape_library.fixture.mjs';
import { fictionalMetadata } from './mixtape_providers.fixture.mjs';

// A named run uses the same offline two-origin harness as the full CI suite.
const files = (await readdir(new URL('./', import.meta.url)))
    .filter((n) => n.endsWith('.scenario.mjs'))
    .sort(),
  requested = process.argv.slice(2);
for (const n of requested)
  if (!files.includes(n)) throw Error(`Unknown browser scenario: ${n}`);
const selected = requested.length ? [...new Set(requested)] : files;
const device = createServer(deviceSite);
device.listen(0, '127.0.0.1');
await once(device, 'listening');
const deviceBase = `http://127.0.0.1:${device.address().port}`;
const rooms = new Rooms({ lookupTitle: titleLookup(fictionalMetadata) });
const server = createServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${server.address().port}`;
const library = new PlaylistLibrary({
  send: libraryProvider,
  clientId: 'fixture-client',
  redirect: base + '/api/spotify/callback',
  youtubeKey: 'fixture-key',
});
server.on('request', app(roomApi(rooms, undefined, library), deviceBase));
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--disable-gpu', '--disable-dev-shm-usage'],
  });
  for (const file of selected) {
    const contexts = [],
      errors = [];
    async function newContext(options) {
      const context = await browser.newContext(options);
      contexts.push(context);
      context.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
      context.setDefaultTimeout(process.env.CI ? 15000 : 8000);
      // The same traffic guard applies to independent partner devices, not just the host.
      await context.route(/^https?:/, (route) => {
        const url = new URL(route.request().url());
        if (url.origin === base || url.origin === deviceBase) return route.continue();
        errors.push('Unmocked external request: ' + url.origin);
        return route.abort();
      });
      return context;
    }
    try {
      const context = await newContext(),
        page = await context.newPage();
      await (await import('./' + file)).run({ page, context, newContext, base, assert });
      assert.deepEqual(errors, []);
      console.log('PASS ' + file);
    } catch (error) {
      if (process.env.GITHUB_ACTIONS === 'true')
        console.error(failureLocation(file, error));
      throw error;
    } finally {
      await Promise.all(contexts.map((context) => context.close()));
    }
  }
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  device.closeAllConnections();
  await new Promise((resolve) => device.close(resolve));
}
