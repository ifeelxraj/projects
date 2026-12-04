import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { DeskStore } from '../free-demo-account/demo_account_store.mjs';
import { handler } from './trading_terminal_server.mjs';
import { sample } from '../finance/finance_runway.mjs';
async function service(fn) {
  const db = new DeskStore(),
    server = createServer(handler(db));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (path, data, key) => {
    const r = await fetch(base + path, {
      method: data ? 'POST' : 'GET',
      headers: {
        ...(data ? { 'content-type': 'application/json' } : {}),
        ...(key ? { 'x-tapehouse-key': key } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    return [
      r.status,
      r.headers.get('content-type')?.includes('json') ? await r.json() : await r.text(),
    ];
  };
  try {
    await fn(call);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    db.close();
  }
}
test('private cursor, order, reconnect and CSV; guest cannot impersonate account by public ID', () =>
  service(async (call) => {
    const [, g] = await call('/api/view?minute=17');
    assert.equal(g.bars.length, 18);
    assert.equal(g.account, null);
    const [status, a] = await call('/api/accounts', { alias: 'Demo One', scene: 'range' });
    assert.equal(status, 201);
    const key = a.key,
      act = {
        version: 0,
        nonce: 'test_http_order_1',
        action: {
          type: 'order',
          order: { symbol: 'VYRA', side: 'buy', kind: 'market', qty: 3, limit: null },
        },
      };
    let [st, v] = await call('/api/change', act, key);
    assert.equal(st, 200);
    assert.equal(v.account.holdings[0].qty, 3);
    assert.equal((await call('/api/change', act, key))[1].desk.version, 1);
    assert.equal((await call('/api/view?minute=374', null, key))[1].t, g.start);
    assert.equal((await call('/api/view', null, a.state.desk.id))[0], 401);
    assert.match((await call('/api/fills.csv', null, key))[1], /VYRA,buy,3/);
    assert.equal((await call('/api/fills.csv'))[0], 401);
    assert.ok(!JSON.stringify(v).includes(key));
  }));
test('reset needs confirmation, clears brokerage positions but keeps a saved plan and watchlist', () =>
  service(async (call) => {
    const [, a] = await call('/api/accounts', { alias: 'Demo 2', scene: 'rotation' });
    let v = 0;
    const send = async (action) => {
      const [status, r] = await call(
        '/api/change',
        { version: v, nonce: 'request_http_' + v + '_' + action.type, action },
        a.key,
      );
      if (status === 200) v = r.desk.version;
      return [status, r];
    };
    await send({ type: 'plan', plan: sample });
    await send({ type: 'watch', symbol: 'MORI', on: true });
    await send({ type: 'advance', minutes: 15 });
    assert.equal((await send({ type: 'reset', scene: 'rebound', confirm: 'no' }))[0], 400);
    const [st, r] = await send({ type: 'reset', scene: 'rebound', confirm: 'RESET' });
    assert.equal(st, 200);
    assert.equal(r.scene, 'rebound');
    assert.equal(r.t, r.start);
    assert.ok(r.watch.includes('MORI'));
    assert.deepEqual(r.plan, sample);
    for (const path of [
      '/trading-terminal/build/tapehouse.sqlite',
      '/free-demo-account/demo_account_store.mjs',
      '/.git/config',
      '/api/unknown',
    ])
      assert.equal((await call(path))[0], 404);
  }));

test('guest scrubbing and settings are separate from a funded desk; invalid scene types are rejected', () =>
  service(async (call) => {
    for (const scene of [[], ['range'], null, false, {}, 'unknown'])
      assert.equal((await call('/api/accounts', { alias: 'Desk test', scene }))[0], 400);
    const [, a] = await call('/api/accounts', { alias: 'Fixed desk', scene: 'range' });
    const [, g] = await call('/api/view?minute=0&scene=rebound&symbol=NILA');
    assert.equal(g.scene, 'rebound');
    assert.equal(g.bars.length, 1);
    assert.equal(g.account, null);
    const [, d] = await call('/api/view?minute=0&scene=rebound&symbol=NILA', null, a.key);
    assert.equal(d.scene, 'range');
    assert.equal(d.t, d.start);
    assert.ok(d.bars.length > 1);
    for (const query of ['symbol=NOPE', 'minute=-1', 'minute=375', 'scene=missing'])
      assert.equal((await call('/api/view?' + query))[0], 400);
  }));
