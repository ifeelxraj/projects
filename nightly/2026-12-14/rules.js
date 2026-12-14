globalThis.NightGame = (() => {
"use strict";
const meta = {"format": 2, "day": "2026-12-14", "kind": "phishing", "name": "Glass Report Handoff Desk", "purpose": "Practice handling an already-reported suspicious message using incident metadata, an independently verified contact and the right support team. No message bodies or addresses.", "question": "Which report has enough documented follow-up for a handoff?", "label": "Phishing response", "rules": {"ackMinutes": 66, "handoffMinutes": 52, "updateHours": 21}, "fingerprint": "d9126eab3be75e0bff2c48335f8cde893c24c90b0b976845e33bd76b17554f76"};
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

const routes = {
  'reported only': 'mail review',
  'account details shared': 'account support',
  'a file was opened': 'device support',
  'a payment was made': 'payment support',
};
const policy = `After a report, retain evidence, use an independent known contact, and route observed impact to the appropriate desk. Acknowledge within ${p.ackMinutes} min, hand off within ${p.handoffMinutes} more, and set a follow-up within ${p.updateHours} h. This is a response drill, not an email detector.`;
function evaluateRecord(d) {
  keys(d, [
    'reported_minute',
    'ack_minute',
    'handoff_minute',
    'next_update_hours',
    'effect',
    'assigned_desk',
    'evidence_recorded',
    'separate_channel',
  ]);
  const ack = int(d.ack_minute) - int(d.reported_minute),
    hand = int(d.handoff_minute) - d.ack_minute;
  const desk = routes[one(d.effect, Object.keys(routes))];
  one(d.assigned_desk, Object.values(routes));
  return [
    check(
      'route',
      'Impact-based support desk',
      d.assigned_desk === desk,
      `Observed: ${d.effect}. Required desk: ${desk}.`,
    ),
    check(
      'evidence',
      'Evidence retained',
      flag(d.evidence_recorded),
      'Record a reference in your organization’s established reporting channel.',
    ),
    check(
      'contact',
      'Independent contact',
      flag(d.separate_channel),
      'Use the known help desk, not the reported message.',
    ),
    check('ack', 'Time to acknowledge', ack >= 0 && ack <= p.ackMinutes, `${ack} minutes`),
    check(
      'handoff',
      'Time to hand off',
      hand >= 0 && hand <= p.handoffMinutes,
      `${hand} minutes after acknowledgement`,
    ),
    check(
      'update',
      'Next update',
      int(d.next_update_hours, 1) <= p.updateHours,
      `${d.next_update_hours} hours`,
    ),
  ];
}

return {meta,inspect,policy};
})();
