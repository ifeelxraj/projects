globalThis.NightGame = (() => {
"use strict";
const meta = {"format": 2, "day": "2026-12-07", "kind": "data-quality", "name": "Cobalt Import Contract Desk", "purpose": "Validate small synthetic measurement tables before import: identifiers, units, ranges and sampling gaps. Nothing is uploaded or written to a database.", "question": "Which table is ready for import under this measurement contract?", "label": "Data engineering", "rules": {"unit": "percent", "low": 7, "high": 97, "minRows": 4, "gapMinutes": 9}, "fingerprint": "90370be470645c499d10da624f84399756a9361a6be778a3d4d56eb36f9b5dc5"};
const p=meta.rules;
// Input is data, not a command, URL or executable template.
function demand(value, message) {
  if (!value) throw new TypeError(message);
}
function record(x) {
  demand(
    x !== null && typeof x === 'object' && !Array.isArray(x),
    'Expected a JSON object.',
  );
  return x;
}
function keys(x, fields) {
  record(x);
  demand(
    Object.keys(x).length === fields.length && fields.every((k) => Object.hasOwn(x, k)),
    `Expected exactly: ${fields.join(', ')}.`,
  );
}
function int(v, lo = 0, hi = 1000000) {
  demand(
    Number.isSafeInteger(v) && v >= lo && v <= hi,
    `Expected a whole number from ${lo} to ${hi}.`,
  );
  return v;
}
function flag(v) {
  demand(typeof v === 'boolean', 'Expected true or false.');
  return v;
}
function word(v, limit = 120) {
  demand(
    typeof v === 'string' && v.trim().length > 0 && [...v].length <= limit,
    `Expected 1–${limit} characters of text.`,
  );
  return v;
}
function list(v, max) {
  demand(
    Array.isArray(v) && v.length > 0 && v.length <= max,
    `Expected a list of 1–${max} records.`,
  );
  return v;
}
function one(v, vs) {
  demand(vs.includes(v), `Expected one of: ${vs.join(', ')}.`);
  return v;
}
function check(id, label, pass, detail) {
  return { id, label, pass: Boolean(pass), detail: String(detail) };
}
function inspect(value) {
  try {
    const checks = evaluateRecord(record(value));
    return { ok: checks.every((c) => c.pass), checks };
  } catch (e) {
    return { ok: false, checks: [check('format', 'Record format', false, e.message)] };
  }
}

const policy = `Accept at least ${p.minRows} rows with unique identifiers. Measurements must be in ${p.unit}, range ${p.low}–${p.high} inclusive, in increasing time order with gaps of at most ${p.gapMinutes} minutes.`;
function evaluateRecord(d) {
  keys(d, ['rows']);
  const rows = list(d.rows, 100),
    ids = new Set();
  let wrong = 0,
    outside = 0,
    gaps = 0,
    last = null;
  for (const row of rows) {
    keys(row, ['id', 'minute', 'unit', 'value']);
    ids.add(int(row.id));
    const t = int(row.minute),
      v = int(row.value, -1000000);
    if (word(row.unit, 32) !== p.unit) wrong++;
    if (v < p.low || v > p.high) outside++;
    if (last !== null && (t <= last || t - last > p.gapMinutes)) gaps++;
    last = t;
  }
  return [
    check('volume', 'Batch size', rows.length >= p.minRows, `${rows.length} rows`),
    check(
      'unique',
      'Unique identifiers',
      ids.size === rows.length,
      `${rows.length - ids.size} repeated IDs`,
    ),
    check('unit', 'Expected unit', !wrong, `${wrong} mismatches`),
    check('range', 'Measurement range', !outside, `${outside} out of range`),
    check(
      'cadence',
      'Sampling continuity',
      !gaps,
      `${gaps} reversed, repeated or long intervals`,
    ),
  ];
}

return {meta,inspect,policy};
})();
