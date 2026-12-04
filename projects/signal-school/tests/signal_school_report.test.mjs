import test from 'node:test';
import assert from 'node:assert/strict';
import { cell, csv, table, handout } from '../signal_school_report.mjs';
import { lookup } from '../signal_school_cli.mjs';
test('reports preserve exact rational evidence and quote text for spreadsheet readers', async () => {
  const s = await lookup('inclusive.form.014'),
    rows = table(s);
  assert.equal(rows.length, 7);
  assert.equal(rows[0].denominator, s.row.x[0][1] + 50);
  assert.equal(csv(s).trim().split('\r\n').length, 8);
  assert.ok(handout(s).includes(s.c.scope));
  assert.equal(cell('say "hi"'), '"say ""hi"""');
  assert.ok(cell(' =expr').startsWith(`"'`));
});
