globalThis.NightGame = (() => {
"use strict";
const meta = {"format": 2, "day": "2026-12-05", "kind": "osint", "name": "Azure Source Ledger", "purpose": "Review a fictional public-service claim. Trace records to independent original sources, distinguish reprints and surface contradictory or withdrawn evidence. No people or live lookups.", "question": "Which evidence packet has enough independent, current originals to merit review?", "label": "OSINT source verification", "rules": {"maxAge": 113, "origins": 5, "archived": 2, "archiveAge": 29}, "fingerprint": "319196556bdf24a4f6ffd5c1c9ab41eb829ea0c1aeef14873ab9847a89ce8d2b"};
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

const policy = `Look for ${p.origins} distinct original sources no more than ${p.maxAge} days old. At least ${p.archived} original-source captures must be no older than ${p.archiveAge} days. Reprints and withdrawn records do not corroborate a claim. A current original disputing it requires review. This profile does not establish truth.`;
function evaluateRecord(d) {
  keys(d, ['claim', 'sources']);
  word(d.claim);
  const roots = new Set(),
    captures = new Set();
  let disputes = 0,
    excluded = 0;
  for (const s of list(d.sources, 32)) {
    keys(s, ['origin', 'form', 'stance', 'age_days', 'capture_age_days', 'withdrawn']);
    const root = word(s.origin, 60).trim().toLowerCase(),
      form = one(s.form, ['original', 'reprint']),
      stance = one(s.stance, ['supports', 'disputes']);
    const age = int(s.age_days),
      capture = int(s.capture_age_days),
      withdrawn = flag(s.withdrawn);
    demand(capture <= age, 'A capture cannot predate publication.');
    if (withdrawn || age > p.maxAge || form !== 'original') {
      excluded++;
      continue;
    }
    if (stance === 'disputes') {
      disputes++;
      continue;
    }
    roots.add(root);
    if (capture <= p.archiveAge) captures.add(root);
  }
  return [
    check(
      'origins',
      'Independent current origins',
      roots.size >= p.origins,
      `${[...roots].join(', ') || 'No counted originals'} (${roots.size} distinct); ${excluded} stale, reprinted or withdrawn records excluded.`,
    ),
    check(
      'archive',
      'Freshly captured originals',
      captures.size >= p.archived,
      `${captures.size} independent captures`,
    ),
    check(
      'conflict',
      'Unresolved contradictions',
      disputes === 0,
      `${disputes} current original disputes`,
    ),
  ];
}

return {meta,inspect,policy};
})();
