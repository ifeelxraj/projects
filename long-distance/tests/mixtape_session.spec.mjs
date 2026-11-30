import test from 'node:test';
import assert from 'node:assert/strict';
import { serving } from './between_us_http_fixture.mjs';
import { app } from '../server/between_us_app.mjs';
import { roomApi } from '../server/mixtape_api.mjs';
import { Rooms } from '../server/mixtape_rooms.mjs';
import { RoomClient } from '../mixtape/mixtape_client.mjs';

const post = (url, data, extra = {}) =>
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...extra },
    body: JSON.stringify(data),
  });

test('both seats can create, join, poll, edit and close when the gateway owns Authorization', () =>
  serving(app(roomApi()), async (base) => {
    const throughGateway = (url, options) =>
      fetch(base + url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer gateway-session',
        },
      });
    const host = new RoomClient(throughGateway),
      partner = new RoomClient(throughGateway);
    const { id, key, ...first } = await host.create(),
      invite = { id, key };
    assert.equal(first.listeners, 1);
    assert.equal(first.revision, 0);
    assert.deepEqual(first.state.queue, []);
    assert.equal((await partner.read(invite)).listeners, 2);
    await host.edit(invite, 0, { kind: 'dedicate', text: 'Across two browsers' });
    await assert.rejects(
      partner.edit(invite, 0, { kind: 'dedicate', text: 'stale' }),
      (e) => e.status === 409,
    );
    const current = await partner.read(invite);
    assert.equal(current.state.dedication, 'Across two browsers');
    assert.equal(current.revision, 1);
    assert.ok(!JSON.stringify(current).includes(key));
    assert.deepEqual(await partner.close(invite), { closed: true });
    await assert.rejects(host.read(invite), (e) => e.status === 404);
  }));

test('every session operation requires the correct body capability, even with a valid legacy header', () =>
  serving(app(roomApi()), async (base) => {
    const { id, key } = await (await post(base + '/api/rooms', {})).json(),
      url = `${base}/api/rooms/${id}/session`;
    const correctHeader = { Authorization: 'Bearer ' + key },
      wrong = (key[0] === 'a' ? 'b' : 'a') + key.slice(1);
    for (const op of ['read', 'edit', 'close'])
      for (const badKey of [undefined, wrong]) {
        const r = await post(
          url,
          { op, key: badKey, revision: 0, action: { kind: 'heart' } },
          correctHeader,
        );
        assert.equal(r.status, 404);
        assert.ok(!(await r.text()).includes(key));
      }
    assert.equal((await fetch(url, { headers: correctHeader })).status, 405);
    assert.equal((await post(url, { op: 'unknown', key })).status, 400);
    assert.equal(
      (await post(url, { op: 'read', key }, { 'Sec-Fetch-Site': 'cross-site' })).status,
      403,
    );
    assert.equal(
      (await post(url, { op: 'read', key }, { 'Content-Type': 'text/plain' })).status,
      415,
    );
    assert.equal(
      (await post(url, { op: 'read', key, padding: 'x'.repeat(8192) })).status,
      413,
    );
    const r = await post(url, { op: 'read', key });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    assert.equal((await r.json()).revision, 0);
  }));

test('expired sessions stay closed; a fresh creation is independent of the old invitation', () => {
  let now = 0;
  const rooms = new Rooms({ now: () => now, idle: 10, life: 20 });
  return serving(app(roomApi(rooms)), async (base) => {
    const client = new RoomClient((p, opts) => fetch(base + p, opts)),
      old = await client.create();
    now = 11;
    await assert.rejects(client.read(old), (e) => e.status === 404);
    const fresh = await client.create();
    assert.notEqual(fresh.id, old.id);
    assert.equal(fresh.listeners, 1);
    assert.equal((await client.read(fresh)).revision, 0);
    await assert.rejects(client.close(old), (e) => e.status === 404);
  });
});
