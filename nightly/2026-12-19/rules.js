globalThis.NightGame = (() => {
"use strict";
const meta = {"format": 2, "day": "2026-12-19", "kind": "energy", "name": "Slate Sun Budget Studio", "purpose": "Compare daily energy and overnight storage budgets for a fictional solar-powered exhibit. This estimates watt-hours; it is not electrical installation advice.", "question": "Which exhibit budget covers daytime energy, overnight use and the required reserve?", "label": "Sustainable technology", "rules": {"yieldPct": 67, "reservePct": 38, "spareWh": 123, "nightHours": 7}, "fingerprint": "238ac428071e21ef4e2d89b330343b3b7eb893d9f0cdfd5e62323dde05ee8fcd"};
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

const policy = `Estimate harvest at ${p.yieldPct}% of nominal panel watt-hours. Allow ${p.nightHours} night hours, leave ${p.reservePct}% of storage untouched, and finish with at least ${p.spareWh} Wh above daily demand. Planning estimates, not installation instructions.`;
function evaluateRecord(d) {
  keys(d, [
    'day_load_w',
    'day_hours',
    'night_load_w',
    'panel_w',
    'sun_hours',
    'storage_wh',
  ]);
  const night = int(d.night_load_w, 1) * p.nightHours,
    day = int(d.day_load_w, 1) * int(d.day_hours, 1, 24 - p.nightHours),
    sun = int(d.sun_hours, 1, 24 - p.nightHours),
    harvest = Math.floor((int(d.panel_w, 1) * sun * p.yieldPct) / 100),
    usable = Math.floor((int(d.storage_wh, 1) * (100 - p.reservePct)) / 100);
  return [
    check(
      'balance',
      'Daily energy balance',
      harvest - day - night >= p.spareWh,
      `${harvest} Wh harvested − ${day + night} Wh used = ${harvest - day - night} Wh spare`,
    ),
    check(
      'overnight',
      'Usable overnight storage',
      usable >= night,
      `${usable} Wh available; ${night} Wh required`,
    ),
  ];
}

return {meta,inspect,policy};
})();
