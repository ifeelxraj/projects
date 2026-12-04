import test from 'node:test';
import assert from 'node:assert/strict';
import { proof, receipt } from '../signal_school_receipt.mjs';
test('a receipt imports only original evidence and recomputes marks instead of trusting a claimed pass', async () => {
  const st = {
      c: { rules: [{ id: 'loss', op: 'net', side: 'max' }] },
      m: { limits: [10] },
      row: { id: 'recovery.school.008', x: [[14, 3]] },
    },
    r = receipt(st, ['loss'], 'review');
  const load = async () => st;
  assert.ok((await proof(JSON.stringify(r), load)).exact);
  assert.equal((await proof(JSON.stringify({ ...r, selected: [] }), load)).exact, false);
  for (const v of [
    { ...r, exact: true },
    { ...r, evidence: [[10, 3]] },
    { ...r, selected: ['outside'] },
  ])
    await assert.rejects(proof(JSON.stringify(v), load));
  await assert.rejects(proof('x'.repeat(8193), load));
});
