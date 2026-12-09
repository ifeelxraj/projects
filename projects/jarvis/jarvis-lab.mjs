#!/usr/bin/env node
/** Reproduce fictional focus decisions without reading, changing or exporting a real desk. */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, openSync, closeSync, readSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  COUNT,
  SPAN,
  START,
  caseId,
  hash,
  material,
  packs,
  shardName,
  workedOrdinal,
} from './lab/jarvis-focus-cases.mjs';
import { record } from './lab/jarvis-focus-oracle.mjs';
import { respond } from './public/jarvis-engine.mjs';
import { freshState, idText } from './public/jarvis-state.mjs';

export const SHELF = fileURLToPath(new URL('./examples/focus-lab/', import.meta.url));
export function catalog(root = SHELF) {
  const known = new Map(packs.map((p) => [p.folder, p])),
    out = new Map();
  for (const e of readdirSync(root, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    if (!e.isDirectory()) continue;
    const p = known.get(e.name);
    if (!p) throw new Error('Unknown workbook folder: ' + e.name);
    out.set(p.code, { p, dir: join(root, e.name) });
  }
  return out;
}
export function verifyPack(entry, seen = new Set()) {
  const { p, dir } = entry;
  const h = createHash('sha256'),
    files = [];
  for (let begin = 1; begin <= COUNT; begin += SPAN) {
    const rows = [];
    for (let n = begin; n < begin + SPAN; n++) {
      const c = record(p, n);
      if (seen.has(c.input.physical)) throw new Error('Duplicate physical query: ' + c.id);
      seen.add(c.input.physical);
      rows.push(JSON.stringify(c) + '\n');
    }
    const name = shardName((begin - 1) / SPAN + 1),
      want = rows.join('');
    files.push(name);
    if (readFileSync(join(dir, name), 'utf8') !== want)
      throw new Error('Stored case does not reproduce: ' + p.folder + '/' + name);
    h.update(name + '\0' + want);
  }
  if (JSON.stringify(readdirSync(dir).sort()) !== JSON.stringify(files))
    throw new Error('Unexpected workbook members: ' + p.code);
  return { chapter: p.code, cases: COUNT, shards: files.length, sha256: h.digest('hex') };
}
export function replayCase(books, id) {
  const match = /^(J\d{2})-(\d{4})$/.exec(id);
  if (!match || !books.has(match[1])) throw new Error('Choose a published case ID from list.');
  const n = Number(match[2]),
    { p, dir } = books.get(match[1]);
  const spec = material(p, n),
    c = record(p, n);
  const path = join(dir, shardName(1 + Math.floor((n - 1) / SPAN)));
  if (readFileSync(path, 'utf8').split('\n')[(n - 1) % SPAN] !== JSON.stringify(c))
    throw new Error('Stored case did not reproduce: ' + id);
  return { p, spec, c, n };
}
function localDate(t) {
  const d = new Date(t),
    pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function publicReplay(ctx) {
  const { spec, c } = ctx;
  let state = freshState();
  const commands = [];
  function run(cmd, kind) {
    const r = respond(cmd, state, START);
    if (r.kind !== kind) throw new Error('Public replay failed for ' + c.id + ': ' + r.text);
    state = r.state;
    commands.push(cmd);
    return r;
  }
  for (const t of spec.tasks)
    run(
      `add task ${t.title} | ${t.minutes}m | ${t.priority}${t.due === null ? '' : ' | by ' + localDate(t.due)}`,
      'task',
    );
  for (const t of spec.tasks) if (t.done) run('done ' + idText('T', t.id), 'task');
  for (const [i, a] of state.tasks.entries())
    for (const key of ['id', 'title', 'minutes', 'priority', 'due', 'done'])
      if (a[key] !== spec.tasks[i][key]) throw new Error('Task did not round-trip: ' + c.id);
  const r = run(`plan ${c.input.minutes} minutes`, 'plan');
  if (
    r.plan.used !== c.expected.used ||
    r.plan.score !== c.expected.points ||
    JSON.stringify(r.plan.steps.map((t) => t.id)) !== JSON.stringify(c.expected.ids)
  )
    throw new Error('Public plan differs from stored reference: ' + c.id);
  return {
    id: c.id,
    simulatedStart: new Date(START).toISOString(),
    commands,
    reply: r.text,
    plan: r.plan,
  };
}
export function frontier(books, ctx) {
  const offset = (ctx.n - 1) % 126;
  return Array.from({ length: 7 }, (_, j) => {
    const { c } = replayCase(books, caseId(ctx.p.code, 1 + 126 * j + offset));
    return {
      id: c.id,
      minutes: c.input.minutes,
      used: c.expected.used,
      points: c.expected.points,
      ids: c.expected.ids,
    };
  });
}
export function receipt(ctx) {
  const { c } = ctx;
  const { plan } = publicReplay(ctx);
  return {
    format: 'Jarvis focus receipt v1',
    id: c.id,
    physical: c.input.physical,
    case_sha256: hash(JSON.stringify(c)),
    points: plan.score,
    minutes_used: plan.used,
    steps: plan.steps.map((t) => t.id),
    optimal_sets: c.expected.optima,
  };
}
function readReceipt(path) {
  if (!statSync(path).isFile()) throw new Error('Choose a regular receipt file.');
  const fd = openSync(path, 'r'),
    buf = Buffer.alloc(65537);
  let total = 0;
  try {
    while (total < buf.length) {
      const n = readSync(fd, buf, total, buf.length - total, null);
      if (!n) break;
      total += n;
    }
  } finally {
    closeSync(fd);
  }
  if (total >= buf.length) throw new Error('Receipt exceeds 64 KiB.');
  return JSON.parse(buf.subarray(0, total).toString('utf8'));
}
function equal(a, b) {
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return a === b;
  const ak = Object.keys(a).sort(),
    bk = Object.keys(b).sort();
  return (
    Array.isArray(a) === Array.isArray(b) &&
    ak.length === bk.length &&
    ak.every((k, i) => k === bk[i] && equal(a[k], b[k]))
  );
}
export function verifyReceipt(books, doc) {
  if (!doc || doc.format !== 'Jarvis focus receipt v1' || typeof doc.id !== 'string')
    throw new Error('Not a Jarvis focus receipt.');
  const want = receipt(replayCase(books, doc.id));
  if (!equal(doc, want)) throw new Error('Receipt differs from local case.');
  return { id: want.id, reproduced: true, case_sha256: want.case_sha256 };
}
const escape = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
export function sheet(ctx) {
  const { p, c, spec } = ctx,
    r = publicReplay(ctx);
  const lines = spec.tasks
    .map(
      (t) =>
        `<article><h3>${escape(t.title)}</h3><p>${idText('T', t.id)} · ${t.minutes} min · ${t.priority} · ${t.done ? 'already complete' : c.expected.ids.includes(t.id) ? 'selected' : 'not selected'}</p><p>${t.due === null ? 'No individual deadline' : `Deadline: ${(t.due - START) / 60000} minutes from start`}</p></article>`,
    )
    .join('');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>${c.id} · Jarvis focus lab</title><style>*{box-sizing:border-box}body{font:16px/1.55 system-ui,sans-serif;color:#18332f;background:#f4f7f4;max-width:56rem;margin:auto;padding:clamp(.7rem,3vw,2rem)}header{border-top:5px solid #337e72}h1,h2,h3{line-height:1.18}article,section{padding:.7rem 1rem;border:1px solid #b6c9c0;border-radius:6px;background:#fff;margin:.5rem 0}article h3,article p{margin:.3rem 0}.tasks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(13rem,100%),1fr));gap:.4rem}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}small{color:#49615c}@media print{body{background:white}article,section{break-inside:avoid}}</style><header><p>JARVIS / FOCUS LAB / ${c.id}</p><h1>${escape(p.desk.title)} · ${escape(p.mode)}</h1><p>${escape(p.desk.question)}</p></header><section><h2>Recommended block</h2><pre>${escape(r.reply)}</pre></section><h2>The original queue</h2><div class="tasks">${lines}</div><section><h2>How certain is the choice?</h2><p>${c.expected.optima} optimal set(s) among ${c.expected.feasible} feasible sets, including the empty set. The score maximizes points, then task count, then unused time. A stable tie-break selects one representative.</p><p>${escape(p.desk.hint)}</p></section><small>Fictional planning exercise. No real workspace, account or calendar was accessed.</small></html>\n`;
}
const HELP =
  'node jarvis-lab.mjs list | check [CODE|--complete] | show|replay|frontier|sheet|receipt CASE | verify FILE';
export function run(args, root = SHELF) {
  const [cmd, id, ...rest] = args;
  if (rest.length) throw new Error(HELP);
  const books = catalog(root);
  if (cmd === 'list' && !id)
    return [...books.values()].map(({ p }) => ({
      code: p.code,
      desk: p.desk.title,
      mode: p.mode,
      cases: COUNT,
      worked: caseId(p.code, workedOrdinal),
    }));
  if (cmd === 'check') {
    if (id === '--complete' && books.size !== packs.length)
      throw new Error('Complete check requires every workbook.');
    if (id && id !== '--complete' && !books.has(id)) throw new Error('Unknown workbook.');
    const seen = new Set();
    return (id && id !== '--complete' ? [books.get(id)] : [...books.values()]).map((e) =>
      verifyPack(e, seen),
    );
  }
  if (cmd === 'verify' && id) return verifyReceipt(books, readReceipt(id));
  if (!id || !['show', 'replay', 'frontier', 'sheet', 'receipt'].includes(cmd)) throw new Error(HELP);
  const ctx = replayCase(books, id);
  if (cmd === 'show')
    return {
      desk: ctx.p.desk.title,
      mode: ctx.p.mode,
      question: ctx.p.desk.question,
      tasks: ctx.spec.tasks.map((t) => ({ ...t, due: t.due === null ? null : (t.due - START) / 60000 })),
      deadline_unit: 'minutes after simulated start',
      ...ctx.c,
    };
  if (cmd === 'frontier') return frontier(books, ctx);
  if (cmd === 'sheet') return sheet(ctx);
  if (cmd === 'receipt') return receipt(ctx);
  return publicReplay(ctx);
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const result = run(process.argv.slice(2));
    process.stdout.write(typeof result === 'string' ? result : JSON.stringify(result, null, 2) + '\n');
  } catch (e) {
    console.error('Jarvis lab: ' + e.message);
    process.exitCode = 1;
  }
}
