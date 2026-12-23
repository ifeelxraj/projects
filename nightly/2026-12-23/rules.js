globalThis.NightGame = (() => {
"use strict";
const meta = {"format": 2, "day": "2026-12-23", "kind": "recovery", "name": "Maple Restore Point Desk", "purpose": "Compare fictional backup records against a recovery-time and data-loss budget. This is a recovery tabletop, not a test of any real backup.", "question": "Which documented restore point meets this exercise\u2019s recovery requirements?", "label": "Ransomware recovery", "rules": {"rpoHours": 19, "rtoMinutes": 117, "drillDays": 90}, "fingerprint": "aea30dbe701a95fccbe2e2ab0344c2a2200dbfd0f14cee65575617c108a4cfe0"};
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

const policy = `Use a separately held, integrity-checked copy from before the incident. Maximum data gap: ${p.rpoHours} h; recovery budget: ${p.rtoMinutes} min including validation; last successful drill within ${p.drillDays} days.`;
function evaluateRecord(d) {
  keys(d, [
    'age_hours',
    'size_gib',
    'read_mib_s',
    'validation_min',
    'last_drill_days',
    'isolated',
    'integrity_checked',
    'before_incident',
  ]);
  const minutes =
    Math.ceil((int(d.size_gib, 1) * 1024) / (60 * int(d.read_mib_s, 1))) +
    int(d.validation_min);
  return [
    check(
      'boundary',
      'Approved recovery point',
      flag(d.before_incident),
      'Must predate the incident boundary.',
    ),
    check(
      'isolation',
      'Separate copy',
      flag(d.isolated),
      d.isolated
        ? 'Independent copy documented.'
        : 'No independently held copy documented.',
    ),
    check(
      'integrity',
      'Integrity evidence',
      flag(d.integrity_checked),
      'A successful recorded check is required.',
    ),
    check(
      'loss',
      'Data-loss window',
      int(d.age_hours) <= p.rpoHours,
      `${d.age_hours} / ${p.rpoHours} hours`,
    ),
    check(
      'time',
      'Transfer and validation',
      minutes <= p.rtoMinutes,
      `${minutes} min estimated / ${p.rtoMinutes} allowed`,
    ),
    check(
      'drill',
      'Restore drill age',
      int(d.last_drill_days) <= p.drillDays,
      `${d.last_drill_days} / ${p.drillDays} days`,
    ),
  ];
}

return {meta,inspect,policy};
})();
