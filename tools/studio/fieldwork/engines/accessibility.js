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
