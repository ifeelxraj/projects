import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { app } from '../server/between_us_app.mjs';
import { roomApi } from '../server/mixtape_api.mjs';
import { keepsakesDemo } from './between_us_keepsakes_demo.mjs';
import { callbackDemo } from './second_line_callback_demo.mjs';
import { firstDispatch } from './halfway_home_dispatch_demo.mjs';
import { postcardDemo } from './between_us_postcards_demo.mjs';

const srv = createServer(app(roomApi()));
srv.listen(0, '127.0.0.1');
await once(srv, 'listening');
try {
  const base = `http://127.0.0.1:${srv.address().port}`,
    post = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' };
  const created = await fetch(base + '/api/rooms', post);
  assert.equal(created.status, 201);
  const { id, hostKey: key, inviteKey } = await created.json(),
    room = base + '/api/rooms/' + id,
    headers = { ...post.headers, Authorization: 'Bearer ' + key };
  const edit = await fetch(room, {
    ...post,
    headers,
    body: JSON.stringify({
      revision: 0,
      action: { kind: 'add', url: 'https://youtu.be/abcdefghijk', label: 'Demo song' },
    }),
  });
  assert.equal(edit.status, 200);
  const command = async (key, op, data = {}) =>
    (
      await fetch(room + '/session', {
        ...post,
        body: JSON.stringify({ key, op, ...data }),
      })
    ).json();
  const guest = await command(inviteKey, 'request', { name: 'June' }),
    { waiting } = await command(key, 'read');
  await command(key, 'admit', { target: waiting[0].id });
  const heard = await command(guest.key, 'read');
  assert.equal(heard.state.queue[0].label, 'Demo song');
  console.log('Mixtape: second reader sees Demo song (no provider contacted)');
  assert.equal((await fetch(room, { method: 'DELETE', headers })).status, 200);
  for (const line of [
    ...keepsakesDemo(),
    ...postcardDemo(),
    firstDispatch(),
    callbackDemo(),
  ])
    console.log(line);
} finally {
  srv.closeAllConnections();
  await new Promise((r) => srv.close(r));
}
