import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { makeServer } from '../jarvis-server.mjs';
async function listen(t, opts = {}) {
  const s = makeServer(opts);
  s.listen(0, '127.0.0.1');
  await once(s, 'listening');
  t.after(
    () =>
      new Promise((resolve) => {
        s.close(resolve);
        s.closeAllConnections();
      }),
  );
  return 'http://127.0.0.1:' + s.address().port;
}
const post = (origin, body) => ({
  method: 'POST',
  headers: { origin, 'content-type': 'application/json' },
  body: JSON.stringify(body),
});
test('self-contained desk serves its assets; local commands need no model', async (t) => {
  const u = await listen(t, { fetcher: () => assert.fail('unexpected model request') });
  for (const f of [
    '/',
    '/jarvis-app.mjs',
    '/jarvis-backup.mjs',
    '/jarvis-backup-view.mjs',
    '/jarvis-engine.mjs',
    '/jarvis-mark.svg',
    '/jarvis-core.svg',
    '/jarvis-console.css',
  ])
    assert.equal((await fetch(u + f)).status, 200);
  assert.equal((await fetch(u + '/README.md')).status, 404);
  assert.deepEqual(await (await fetch(u + '/api/status')).json(), {
    localSkills: true,
    modelEnabled: false,
  });
  assert.equal((await fetch(u + '/api/ask', post(u, { question: 'Hello' }))).status, 503);
});
test('local-model bridge sends exactly the explicit question, with no state or tools', async (t) => {
  let seen = 0;
  const u = await listen(t, {
    model: 'installed-local-model',
    fetcher: async (url, opts) => {
      seen++;
      assert.equal(url, 'http://127.0.0.1:11434/api/chat');
      assert.equal(opts.redirect, 'error');
      const payload = JSON.parse(opts.body);
      assert.equal(payload.stream, false);
      assert.equal(payload.model, 'installed-local-model');
      assert.deepEqual(payload.messages[1], { role: 'user', content: 'Define a focus block' });
      assert.equal(payload.messages.length, 2);
      assert.equal(payload.tools, undefined);
      return Response.json({ message: { content: 'A reserved period of attention.' } });
    },
  });
  assert.equal(
    (await fetch(u + '/api/ask', post(u, { question: 'Define a focus block', notes: [] }))).status,
    400,
  );
  assert.equal(
    (await fetch(u + '/api/ask', post('https://example.invalid', { question: 'Hello' }))).status,
    403,
  );
  assert.deepEqual(
    await (await fetch(u + '/api/ask', post(u, { question: 'Define a focus block' }))).json(),
    { answer: 'A reserved period of attention.' },
  );
  assert.equal(seen, 1);
  assert.throws(() => makeServer({ model: 'installed-local-model', host: '0.0.0.0' }), /loopback/);
});
test('unavailable or malformed model reply is an explicit error, never a fabricated answer', async (t) => {
  const u = await listen(t, {
    model: 'installed-local-model',
    fetcher: async () => new Response('', { status: 503 }),
  });
  const r = await fetch(u + '/api/ask', post(u, { question: 'Hello' }));
  assert.equal(r.status, 502);
  assert.match((await r.json()).error, /Could not get a reply/);
});
