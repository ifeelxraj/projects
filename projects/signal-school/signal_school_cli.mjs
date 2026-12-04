import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { address, evaluate, holds, target } from './signal_school_engine.mjs';
import { repository } from './signal_school_store.mjs';
import { selection } from './signal_school_receipt.mjs';
import { transfer } from './signal_school_transfer.mjs';
import { prompt } from './signal_school_claude.mjs';
const db = repository((p) => readFile(new URL(p, import.meta.url), 'utf8'));
export async function lookup(id) {
  const [key, brief, no] = address(id),
    c = (await db.courses()).find((c) => c.id === key),
    m = c?.missions.find((m) => m.id === brief);
  if (!m) throw Error('Unknown course or brief.');
  const rows = await db.pack(key, brief);
  return { c, m, no, row: rows[no - 1], rows };
}
export async function command(args) {
  const [op, id, ...rest] = args;
  if (op === 'courses' && args.length === 1)
    return (await db.courses()).map((c) => ({
      id: c.id,
      course: c.title,
      briefs: c.missions.map((m) => m.id),
    }));
  if (!['drill', 'grade', 'transfer', 'brief'].includes(op) || !id)
    throw Error(
      'Usage: courses | drill ID | grade ID [HOLD ...] | transfer ID BRIEF | brief ID "Direction"',
    );
  const st = await lookup(id),
    { c, m, row } = st;
  if (op === 'drill' && !rest.length)
    return {
      id,
      title: m.name,
      scope: c.scope,
      brief: m.brief,
      gates: c.rules.map((r, i) => ({
        id: r.id,
        measure: r.label,
        operation: r.op,
        requirement: target(r, m.limits[i]),
        observed: Object.fromEntries(r.fields.map((f, j) => [f, row.x[i][j]])),
      })),
    };
  if (op === 'grade') {
    const selected = selection(c, rest),
      report = evaluate(c, m, row.x),
      actual = holds(report);
    return {
      id,
      selected,
      actual,
      missed: actual.filter((k) => !selected.includes(k)),
      extra: selected.filter((k) => !actual.includes(k)),
    };
  }
  if (op === 'transfer' && rest.length === 1) {
    const x = transfer(st, rest[0]);
    return {
      id,
      brief: x.alt.name,
      changed: x.rows.filter((r) => r.changed).map((x) => x.r.id),
    };
  }
  if (op === 'brief' && rest.length === 1) return prompt(st, rest[0]);
  throw Error('Unexpected arguments.');
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const out = await command(process.argv.slice(2));
    console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
