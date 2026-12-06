import test from 'node:test';
import assert from 'node:assert/strict';
import { deskReport } from './trading_terminal_bracket_report.mjs';
import { runBracket } from './trading_terminal_bracket.mjs';
test('both admissible prices and net outcomes survive presentation; no fictitious winner for a double touch', () => {
  const i = { symbol: 'VYRA', scene: 'rotation', start: 1, stop: 4, take: 4 },
    r = deskReport(i, runBracket(i));
  assert.equal(r.metrics[0][1], '09:17');
  assert.equal(r.metrics[1][1], '-₹0.75');
  assert.equal(r.metrics[2][1], '₹0.35');
  assert.equal(r.table.rows.length, 31);
  assert.equal(r.table.rows[1].at(-1), 'Both touched; order unknown');
  assert.equal(r.table.rows[2].at(-1), 'Already exited');
});

test('evidence link goes to the exit row even when the 30-minute horizon ends with neither barrier touched', () => {
  const i = { symbol: 'VYRA', scene: 'rotation', start: 94, stop: 64, take: 24 },
    r = deskReport(i, runBracket(i)),
    row = r.table.rows[r.witnesses[0].row];
  assert.equal(row.at(-1), 'Window close');
  assert.equal(row[0], r.metrics[0][1]);
});
