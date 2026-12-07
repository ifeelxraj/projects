import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { handler } from './trading_terminal_server.mjs';
test('accountless scenario HTTP contract: exact catalog, bounded inputs, portable ledgers, no persistence', async (t) => {
  const server = createServer(handler(null));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  });
  const base = 'http://127.0.0.1:' + server.address().port,
    req = async (path, input, method = input === undefined ? 'GET' : 'POST') => {
      const r = await fetch(base + path, {
        method,
        ...(input === undefined
          ? {}
          : {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(input),
            }),
      });
      assert.equal(r.headers.get('cache-control'), 'no-store');
      return [r.status, await r.json()];
    };
  const [status, catalog] = await req('/api/studies');
  assert.equal(status, 200);
  assert.equal(
    catalog.total,
    catalog.labs.reduce((a, b) => a + b.count, 0),
  );
  assert.equal(catalog.total, 17444);
  assert.deepEqual(
    catalog.labs.map((s) => [s.prefix, s.count]),
    [
      ['D', 840],
      ['P', 840],
      ['E', 800],
      ['C', 1260],
      ['V', 1200],
      ['B', 1200],
      ['U', 1320],
      ['G', 2496],
      ['R', 2496],
      ['X', 2496],
      ['L', 2496],
    ],
  );
  const path = '/api/studies/P-0840',
    [ok, b] = await req(path);
  assert.equal(ok, 200);
  assert.equal(b.id, 'P-0840');
  assert.equal(b.report.table.rows.length, 61);
  const [s, c] = await req(path + '/compare', { inputs: { weight: 0 } });
  assert.equal(s, 200);
  assert.deepEqual(c.referenceMetrics, b.report.metrics);
  assert.notDeepEqual(c.inputs, b.inputs);
  assert.deepEqual(await req(path), [ok, b]);
  assert.equal((await req(path, {}, 'POST'))[0], 405);
  assert.equal((await req(path + '/compare'))[0], 405);
  for (const v of [
    { inputs: { weight: -1 } },
    { inputs: { cash: 1 } },
    { inputs: { start: 315 } },
    { inputs: null },
    { inputs: {}, extra: 1 },
  ])
    assert.equal((await req(path + '/compare', v))[0], 400);
  assert.equal((await req('/api/studies/P-0841'))[0], 400);
});
