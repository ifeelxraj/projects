globalThis.NightGame = (() => {
"use strict";
const meta = {"format": 2, "day": "2026-12-13", "kind": "release", "name": "Sable Release Observatory", "purpose": "Review synthetic canary measurements, error rate, latency and spare capacity before recommending a release for review.", "question": "Which measurement window meets the published release-review budget?", "label": "Software reliability", "rules": {"minRequests": 9000, "maxErrorBps": 14, "p95Ms": 464, "sparePct": 12}, "fingerprint": "3b6a1d245bb9cc777465fc775477294eaf65b11024c172c4d836fe8125a9b10f"};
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

const policy = `Use at least ${p.minRequests} observations, at most ${p.maxErrorBps} basis points of failed requests, p95 latency at most ${p.p95Ms} ms and at least ${p.sparePct}% unused capacity at peak. Synthetic measurements only; nothing is deployed.`;
function evaluateRecord(d) {
  keys(d, ['requests', 'failed', 'p95_ms', 'peak_rps', 'capacity_rps']);
  const total = int(d.requests, 1),
    fail = int(d.failed, 0, total),
    peak = int(d.peak_rps),
    cap = int(d.capacity_rps, 1);
  const bps = Math.ceil((10000 * fail) / total),
    spare = Math.floor((100 * (cap - peak)) / cap);
  return [
    check('sample', 'Observed requests', total >= p.minRequests, total),
    check(
      'errors',
      'Error rate, rounded up',
      bps <= p.maxErrorBps,
      `${bps} basis points (100 bps = 1%)`,
    ),
    check('latency', '95th percentile latency', int(d.p95_ms) <= p.p95Ms, `${d.p95_ms} ms`),
    check('capacity', 'Unused peak capacity', spare >= p.sparePct, `${spare}%`),
  ];
}

return {meta,inspect,policy};
})();
