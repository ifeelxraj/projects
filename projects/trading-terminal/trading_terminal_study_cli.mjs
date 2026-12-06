// No network client and no desk store. Even a supplied receipt's replay.path is DATA, never a destination.
import { open } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { StudyService } from './trading_terminal_study_service.mjs';
import { studyReceipt } from './public/shared/tapehouse_study_receipt.mjs';
import { evidenceCSV } from './public/shared/tapehouse_evidence.mjs';
const maxBytes = 65536;
async function loadReceipt(path) {
  const fd = await open(path, 'r');
  try {
    const stat = await fd.stat();
    if (!stat.isFile() || stat.size > maxBytes)
      throw Error('Choose a regular receipt file no larger than 64 KiB.');
    const buf = Buffer.alloc(maxBytes + 1);
    let n = 0;
    while (n < buf.length) {
      const { bytesRead } = await fd.read(buf, n, buf.length - n, null);
      if (!bytesRead) break;
      n += bytesRead;
    }
    if (n > maxBytes) throw Error('Receipt too large.');
    return JSON.parse(buf.toString('utf8', 0, n));
  } finally {
    await fd.close();
  }
}
export async function verifyReceipt(receipt, service = new StudyService()) {
  if (
    receipt?.format !== 'Tapehouse scenario receipt v1' ||
    typeof receipt.id !== 'string' ||
    !receipt.observed?.inputs
  )
    throw Error('Not a Tapehouse scenario receipt.');
  const v = await service.evaluate(receipt.id, receipt.observed.inputs),
    expected = studyReceipt(v);
  if (!isDeepStrictEqual(receipt, expected))
    throw Error('Receipt differs from the verified baseline or recomputed result.');
  return {
    id: v.id,
    lab: v.lab.key,
    mode: expected.mode,
    reproduced: true,
    scores: expected.observed.scores,
  };
}
export async function studyCommand(args) {
  if (args.length !== 2 || !['receipt', 'csv', 'verify'].includes(args[0]))
    throw Error('Use receipt ID, csv ID or verify RECEIPT.json');
  const [action, target] = args;
  if (action === 'verify')
    return JSON.stringify(await verifyReceipt(await loadReceipt(target)), null, 2) + '\n';
  const v = await new StudyService().evaluate(target);
  return action === 'csv'
    ? evidenceCSV(v.report.table)
    : JSON.stringify(studyReceipt(v), null, 2) + '\n';
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    process.stdout.write(await studyCommand(process.argv.slice(2)));
  } catch (e) {
    console.error('Study not reproduced: ' + e.message);
    process.exitCode = 1;
  }
}
