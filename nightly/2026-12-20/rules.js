globalThis.NightGame = (() => {
"use strict";
const meta = {"format": 2, "day": "2026-12-20", "kind": "audio", "name": "Chalk Mix Capacity Desk", "purpose": "Budget a small podcast mix using actual PCM sample size, channel count, crossfade length and program duration. No microphone or audio upload is needed.", "question": "Which mix fits the delivery window and uncompressed audio budget?", "label": "Audio production", "rules": {"minSeconds": 22, "maxSeconds": 162, "maxMiB": 76, "maxGap": 12}, "fingerprint": "05116386886b36c881e2bf67e3a4e66410b86494b0c8a9b4337fae9969a701cc"};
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

const policy = `Deliver ${p.minSeconds}–${p.maxSeconds} seconds, at most ${p.maxMiB} MiB of uncompressed PCM payload and at most ${p.maxGap}s of inserted silence. Subtract the crossfade overlap once. No estimate of compressed size or file headers.`;
function evaluateRecord(d) {
  keys(d, ['voice_s', 'music_s', 'gap_s', 'crossfade_s', 'rate_hz', 'bits', 'channels']);
  const v = int(d.voice_s, 1, 7200),
    m = int(d.music_s, 1, 7200),
    g = int(d.gap_s, 0, 7200),
    x = int(d.crossfade_s, 0, 7200),
    dur = v + m + g - x;
  const size =
    (((Math.max(0, dur) *
      one(d.rate_hz, [22050, 44100, 48000, 96000, 192000]) *
      one(d.bits, [16, 24, 32])) /
      8) *
      int(d.channels, 1, 8)) /
    1048576;
  return [
    check('overlap', 'Possible crossfade', x <= Math.min(v, m), `${x}s overlap`),
    check('window', 'Mix length', dur >= p.minSeconds && dur <= p.maxSeconds, `${dur}s`),
    check('storage', 'PCM payload', size <= p.maxMiB, `${size.toFixed(2)} MiB`),
    check('pause', 'Inserted silence', g <= p.maxGap, `${g}s`),
  ];
}

return {meta,inspect,policy};
})();
