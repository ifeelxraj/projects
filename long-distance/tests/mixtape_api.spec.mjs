import test from 'node:test';
import assert from 'node:assert/strict';
import { serving } from './between_us_http_fixture.mjs';
import { app } from '../server/between_us_app.mjs';
import { roomApi } from '../server/mixtape_api.mjs';
import { creationGate } from '../server/mixtape_rate.mjs';

const headers = { 'Content-Type': 'application/json' };
test('two HTTP clients can create, read, edit and close the same private mix', () =>
  serving(app(roomApi()), async (base) => {
    const created = await fetch(base + '/api/rooms', {
      method: 'POST',
      headers,
      body: '{}',
    });
    assert.equal(created.status, 201);
    const { id, hostKey: key } = await created.json(),
      u = base + '/api/rooms/' + id,
      h = { ...headers, Authorization: 'Bearer ' + key };
    assert.equal((await fetch(u)).status, 404);
    const edit = await fetch(u, {
      method: 'POST',
      headers: h,
      body: JSON.stringify({ revision: 0, action: { kind: 'dedicate', text: 'hello' } }),
    });
    assert.equal(edit.status, 200);
    assert.equal((await (await fetch(u, { headers: h })).json()).state.dedication, 'hello');
    assert.equal((await fetch(u, { method: 'DELETE', headers: h })).status, 200);
    assert.equal((await fetch(u, { headers: h })).status, 404);
  }));

test('creation quotas expire and cannot grow unbounded', () => {
  let t = 0;
  const allow = creationGate({ limit: 2, span: 5, capacity: 1, now: () => t });
  assert.ok(allow('a'));
  assert.ok(allow('a'));
  assert.equal(allow('a'), false);
  assert.equal(allow('b'), false);
  t = 6;
  assert.ok(allow('b'));
});

test('malformed commands and stale writes leave the room intact over HTTP', () =>
  serving(app(roomApi()), async (base) => {
    const a = await (
        await fetch(base + '/api/rooms', { method: 'POST', headers, body: '{}' })
      ).json(),
      u = base + '/api/rooms/' + a.id,
      h = { ...headers, Authorization: 'Bearer ' + a.hostKey };
    for (const [data, status] of [
      [{ revision: 0, action: { kind: 'add', url: 'not a URL' } }, 422],
      [{ revision: 7, action: { kind: 'pause' } }, 409],
    ])
      assert.equal(
        (await fetch(u, { headers: h, method: 'POST', body: JSON.stringify(data) })).status,
        status,
      );
    assert.equal((await (await fetch(u, { headers: h })).json()).revision, 0);
  }));

test('cross-site browser requests cannot operate the private room service', () =>
  serving(app(roomApi()), async (base) => {
    const r = await fetch(base + '/api/rooms', {
      method: 'POST',
      headers: { ...headers, 'Sec-Fetch-Site': 'cross-site' },
      body: '{}',
    });
    assert.equal(r.status, 403);
  }));
test('missing or malformed actions receive a stable validation message, not a runtime exception', () =>
  serving(app(roomApi()), async (base) => {
    const a = await (
        await fetch(base + '/api/rooms', { method: 'POST', headers, body: '{}' })
      ).json(),
      u = base + '/api/rooms/' + a.id,
      h = { ...headers, Authorization: 'Bearer ' + a.hostKey };
    for (const action of [null, [], {}, false]) {
      const r = await fetch(u, {
        method: 'POST',
        headers: h,
        body: JSON.stringify({ revision: 0, action }),
      });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).error, 'Choose a valid room control.');
    }
  }));
test('two simultaneous writes at the same revision have exactly one winner', () =>
  serving(app(roomApi()), async (base) => {
    const a = await (
        await fetch(base + '/api/rooms', { method: 'POST', headers, body: '{}' })
      ).json(),
      u = base + '/api/rooms/' + a.id,
      h = { ...headers, Authorization: 'Bearer ' + a.hostKey };
    const edits = await Promise.all(
      ['one', 'two'].map((text) =>
        fetch(u, {
          method: 'POST',
          headers: h,
          body: JSON.stringify({ revision: 0, action: { kind: 'dedicate', text } }),
        }),
      ),
    );
    assert.deepEqual(edits.map((r) => r.status).sort(), [200, 409]);
    const snap = await (await fetch(u, { headers: h })).json();
    assert.equal(snap.revision, 1);
    assert.ok(['one', 'two'].includes(snap.state.dedication));
  }));
