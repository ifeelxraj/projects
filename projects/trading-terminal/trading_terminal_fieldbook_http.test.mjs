import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { handler } from './trading_terminal_server.mjs';
import { FieldbookStore } from './trading_terminal_fieldbook_store.mjs';
test('read-only fieldbooks work without any account store, check both shard ends and keep answers out of the prompt', async () => {
  const server = createServer(handler(null));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const list = await (await fetch(base + '/api/fieldbook')).json();
    assert.equal(list.total, 24960);
    for (const id of ['F-0001', 'M-0080', 'T-0081', 'A-6240']) {
      const url = base + '/api/fieldbook/' + id,
        q = await (await fetch(url)).json();
      assert.equal(q.id, id);
      assert.equal(q.solution, undefined);
      const post = async (answer) =>
        fetch(url + '/grade', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answer }),
        });
      const r = await (await post(null)).json();
      assert.equal(r.correct, null);
      assert.equal(
        (
          await (
            await post(
              q.choices.length ? r.solution.answer : (r.solution.answer / 100).toFixed(2),
            )
          ).json()
        ).correct,
        true,
      );
      assert.equal((await post('not a decision')).status, 400);
      assert.equal((await fetch(url + '/grade')).status, 405);
    }
    assert.equal((await fetch(base + '/api/fieldbook/A-0000')).status, 400);
    assert.equal(
      (await fetch(base + '/finance/practice/finance_reserve_001.jsonl')).status,
      404,
    );
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
});
test('missing case material is an unavailable service, not a fabricated zero answer', async () => {
  await assert.rejects(new FieldbookStore('/not/a/practice/root').get('F-0001'), {
    status: 503,
  });
});
