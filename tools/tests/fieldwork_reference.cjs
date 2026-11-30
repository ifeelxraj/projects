// Hand-calculated reference cases; do not reuse the author's answer-generation functions.
const assert = require('node:assert/strict'),
  path = require('node:path');
const root = process.argv[2];
function app(kind) {
  require(path.join(root, kind, 'rules.js'));
  require(path.join(root, kind, 'cards.js'));
  const game = globalThis.NightGame,
    card = globalThis.NightCards[0];
  return [game, card.records[card.answer], game.meta.rules];
}
function finding(app, d, id) {
  const item = app.inspect(d).checks.find((c) => c.id === id);
  assert.ok(item, id);
  return item;
}
{
  const [a, d, p] = app('recovery');
  const b = {
    ...d,
    size_gib: 60,
    read_mib_s: 16,
    validation_min: 7,
    age_hours: p.rpoHours,
  };
  assert.match(finding(a, b, 'time').detail, /71 min estimated/);
  assert.equal(finding(a, b, 'loss').pass, true);
  assert.equal(a.inspect({ ...b, read_mib_s: 0 }).ok, false);
  assert.equal(finding(a, { ...d, isolated: false }, 'isolation').pass, false);
}
{
  const [a, d, p] = app('phishing');
  const b = {
    ...d,
    effect: 'a file was opened',
    assigned_desk: 'device support',
    reported_minute: 50,
    ack_minute: 50 + p.ackMinutes,
    handoff_minute: 50 + p.ackMinutes + p.handoffMinutes,
  };
  assert.equal(a.inspect(b).ok, true);
  assert.equal(finding(a, { ...b, assigned_desk: 'account support' }, 'route').pass, false);
  assert.equal(finding(a, { ...b, ack_minute: 49 }, 'ack').pass, false);
  assert.equal(finding(a, { ...b, separate_channel: false }, 'contact').pass, false);
}
{
  const [a, d, p] = app('osint');
  const s = d.sources.find((s) => s.form === 'original');
  for (const updates of [
    { form: 'reprint' },
    { withdrawn: true },
    { age_days: p.maxAge + 1 },
  ])
    assert.equal(
      finding(a, { ...d, sources: d.sources.map((x) => ({ ...x, ...updates })) }, 'origins')
        .pass,
      false,
    );
  assert.equal(
    finding(a, { ...d, sources: [s, { ...s, origin: s.origin.toUpperCase() }] }, 'origins')
      .pass,
    false,
  );
  assert.equal(
    finding(a, { ...d, sources: [...d.sources, { ...s, stance: 'disputes' }] }, 'conflict')
      .pass,
    false,
  );
}
{
  const [a, d, p] = app('release');
  const b = { ...d, requests: 10000, failed: p.maxErrorBps };
  assert.equal(finding(a, b, 'errors').pass, true);
  assert.equal(finding(a, { ...b, failed: b.failed + 1 }, 'errors').pass, false);
  assert.equal(a.inspect({ ...b, requests: 0 }).ok, false);
}
{
  const [a, d] = app('accessibility');
  assert.match(
    finding(a, { ...d, ink: '#000000', paper: '#ffffff' }, 'contrast').detail,
    /21.00:1/,
  );
  assert.equal(
    finding(a, { ...d, ink: '#777777', paper: '#ffffff' }, 'contrast').pass,
    false,
  );
  assert.equal(a.inspect({ ...d, ink: 'transparent' }).ok, false);
}
{
  const [a, d, p] = app('data-quality');
  const rows = d.rows.map((v, i) => ({ ...v, minute: i * p.gapMinutes }));
  assert.equal(a.inspect({ rows }).ok, true);
  rows[1].id = rows[0].id;
  assert.equal(finding(a, { rows }, 'unique').pass, false);
  rows[1].minute = 0;
  assert.equal(finding(a, { rows }, 'cadence').pass, false);
}
{
  const [a, d, p] = app('energy');
  const b = {
    day_load_w: 20,
    day_hours: 4,
    night_load_w: 5,
    panel_w: 200,
    sun_hours: 5,
    storage_wh: 200,
  };
  assert.match(
    finding(a, b, 'balance').detail,
    new RegExp(`${10 * p.yieldPct} Wh harvested`),
  );
  assert.match(
    finding(a, b, 'overnight').detail,
    new RegExp(`${200 - 2 * p.reservePct} Wh available`),
  );
  assert.equal(a.inspect({ ...d, day_load_w: -1 }).ok, false);
  assert.equal(a.inspect({ ...d, day_hours: 24 }).ok, false);
}
{
  const [a] = app('audio');
  const b = {
    voice_s: 90,
    music_s: 10,
    gap_s: 3,
    crossfade_s: 3,
    rate_hz: 48000,
    bits: 16,
    channels: 1,
  };
  assert.equal(finding(a, b, 'window').detail, '100s');
  assert.equal(finding(a, b, 'storage').detail, '9.16 MiB');
  assert.equal(finding(a, { ...b, crossfade_s: 11 }, 'overlap').pass, false);
}
{
  const [a, d, p] = app('claude-tools');
  const schema = a.toolPack('Fictional catalog note.').tools[0].input_schema;
  assert.equal(schema.type, 'object');
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(new Set(schema.required), new Set(Object.keys(d)));
  assert.equal(a.inspect({ ...d, [p.qty]: String(d[p.qty]) }).ok, false);
  assert.equal(a.inspect({ ...d, [p.text]: '🟠'.repeat(p.maxText) }).ok, true);
  assert.equal(a.inspect({ ...d, [p.text]: '🟠'.repeat(p.maxText + 1) }).ok, false);
  assert.equal(a.inspect({ ...d, surplus: true }).ok, false);
}
{
  const [a, d, p] = app('claude-video');
  assert.equal(a.frameAt(d.shots, d.shots[0].frames - 1).index, 0);
  assert.deepEqual(a.frameAt(d.shots, d.shots[0].frames), { index: 1, progress: 0 });
  const b = {
    ...d,
    shots: d.shots.map((s) => ({ ...s, caption: 'A < B & C', frames: p.fps })),
  };
  // Use an allowed duration even if one exact second is outside a particular edit brief.
  b.shots.forEach((s) => {
    s.frames = Math.max(p.minFrames, Math.min(p.maxFrames, s.frames));
  });
  const vtt = a.subtitles(b);
  assert.match(vtt, /A &lt; B &amp; C/);
  assert.equal((vtt.match(/ --> /g) || []).length, p.shots);
  assert.equal(a.storySchema().properties.shots.minItems, p.shots);
  assert.throws(() => a.subtitles({ ...b, shots: [] }));
}
console.log('Ten independent fieldwork reference profiles passed.');
