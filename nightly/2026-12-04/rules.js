globalThis.NightGame = (() => {
"use strict";
const meta = {"format": 2, "day": "2026-12-04", "kind": "accessibility", "name": "Flint Interface Proof", "purpose": "Check real sRGB text contrast, target dimensions, focus visibility and reduced motion. Meeting this limited profile is not a full accessibility certification.", "question": "Which interface sample meets all the checks in this design brief?", "label": "Interface accessibility", "rules": {"contrast100": 450, "targetPx": 30, "textPx": 20, "motionMs": 82}, "fingerprint": "ab37805ddb0e690bbf8f1088c8d73f16f375ce81033cd0e1215a45dd5a826ece"};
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

const policy = `Text contrast ≥ ${(p.contrast100 / 100).toFixed(1)}:1, text ≥ ${p.textPx}px, both target sides ≥ ${p.targetPx}px, visible keyboard focus, and at most ${p.motionMs}ms of animation in reduced-motion mode. These are this project’s design targets.`;
function luminance(hex) {
  demand(
    typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex),
    'Use an opaque six-digit hex color.',
  );
  const rgb = hex
    .slice(1)
    .match(/../g)
    .map((n) => parseInt(n, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
function evaluateRecord(d) {
  keys(d, [
    'ink',
    'paper',
    'text_px',
    'target_width_px',
    'target_height_px',
    'focus_visible',
    'reduced_motion_ms',
  ]);
  const a = luminance(d.ink),
    b = luminance(d.paper),
    ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const side = Math.min(int(d.target_width_px, 1), int(d.target_height_px, 1));
  return [
    check(
      'contrast',
      'Text contrast',
      ratio >= p.contrast100 / 100,
      `${ratio.toFixed(2)}:1 (test uses the unrounded ratio)`,
    ),
    check('size', 'Text size', int(d.text_px, 1) >= p.textPx, `${d.text_px}px`),
    check('target', 'Smaller target side', side >= p.targetPx, `${side}px`),
    check(
      'focus',
      'Visible keyboard focus',
      flag(d.focus_visible),
      'Test the interactive control with a keyboard.',
    ),
    check(
      'motion',
      'Reduced-motion duration',
      int(d.reduced_motion_ms) <= p.motionMs,
      `${d.reduced_motion_ms}ms`,
    ),
  ];
}

return {meta,inspect,policy};
})();
