globalThis.NightGame = (() => {
"use strict";
const meta = {"format": 2, "day": "2026-12-22", "kind": "claude-video", "name": "Quartz Frame Desk", "purpose": "Turn a short, structured storyboard into a captioned motion graphic. Draft it yourself or use the provided brief in Claude. This browser renders the video locally.", "question": "Which shot list fits the edit brief and can go straight to the renderer?", "label": "Claude storyboard & video", "rules": {"width": 360, "height": 360, "fps": 10, "shots": 2, "minFrames": 10, "maxFrames": 24, "captionLimit": 61, "motifs": ["orbit", "steps", "tiles"]}, "fingerprint": "1b1a25fe5c2c678cc18394d8f24c050af8dad8f9355b498d0c620b3b269eaf7f"};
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

const policy = `Cut ${p.shots} shots at ${p.fps} fps, each ${p.minFrames}–${p.maxFrames} frames. Use up to ${p.captionLimit} characters per caption and one of ${p.motifs.join(', ')}. Output: ${p.width} × ${p.height}, silent WebM.`;
function evaluateRecord(d) {
  keys(d, ['title', 'shots']);
  word(d.title, 64);
  const shots = list(d.shots, 12);
  for (const s of shots) keys(s, ['caption', 'frames', 'motif']);
  return [
    check(
      'count',
      'Number of shots',
      shots.length === p.shots,
      `${shots.length} / ${p.shots}`,
    ),
    check(
      'frames',
      'Shot durations',
      shots.every(
        (s) =>
          Number.isInteger(s.frames) && s.frames >= p.minFrames && s.frames <= p.maxFrames,
      ),
      `${p.minFrames}–${p.maxFrames} frames each`,
    ),
    check(
      'caption',
      'Readable captions',
      shots.every(
        (s) =>
          typeof s.caption === 'string' &&
          s.caption.trim().length > 0 &&
          [...s.caption].length <= p.captionLimit,
      ),
      `Nonempty, up to ${p.captionLimit} characters`,
    ),
    check(
      'motif',
      'Renderable motion',
      shots.every((s) => p.motifs.includes(s.motif)),
      p.motifs.join(' / '),
    ),
  ];
}
function storyBrief(subject) {
  word(subject, 400);
  return `Draft a factual, short motion-graphics storyboard about: ${subject}. Return only JSON with a title (1–64 characters) and shots. Each shot has exactly caption (text), frames (integer), motif (text). ${policy} Do not add URLs, assets or executable code.`;
}
function subtitles(d) {
  demand(inspect(d).ok, 'Invalid storyboard.');
  let frames = 0;
  function stamp(f) {
    const ms = Math.round((1000 * f) / p.fps);
    return `00:${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
  }
  return (
    'WEBVTT\n\n' +
    d.shots
      .map((s) => {
        const start = stamp(frames);
        frames += s.frames;
        const caption = s.caption
          .replace(/[\r\n]+/g, ' ')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        return `${start} --> ${stamp(frames)}\n${caption}\n`;
      })
      .join('\n')
  );
}
function frameAt(shots, frame) {
  for (let i = 0; i < shots.length; i++) {
    if (frame < shots[i].frames)
      return { index: i, progress: frame / Math.max(1, shots[i].frames - 1) };
    frame -= shots[i].frames;
  }
  return { index: shots.length - 1, progress: 1 };
}
function storySchema() {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['title', 'shots'],
    properties: {
      title: { type: 'string', minLength: 1, maxLength: 64, pattern: '\\S' },
      shots: {
        type: 'array',
        minItems: p.shots,
        maxItems: p.shots,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['caption', 'frames', 'motif'],
          properties: {
            caption: {
              type: 'string',
              minLength: 1,
              maxLength: p.captionLimit,
              pattern: '\\S',
            },
            frames: { type: 'integer', minimum: p.minFrames, maximum: p.maxFrames },
            motif: { type: 'string', enum: [...p.motifs] },
          },
        },
      },
    },
  };
}

return {meta,inspect,policy, storyBrief, storySchema, subtitles, frameAt};
})();
// Optional local MCP entry point for the two creative editions. In a browser or require(),
// this block does nothing. Only one pure tool is exposed: no file, shell or HTTP tools.
if (
  typeof module !== 'undefined' &&
  typeof require === 'function' &&
  require.main === module &&
  process.argv[2] === '--mcp'
) {
  const game = globalThis.NightGame,
    p = game.meta.rules,
    film = game.meta.kind === 'claude-video';
  const spec = film
    ? game.storySchema()
    : game.toolPack('An invented catalog note.').tools[0].input_schema;
  const tool = {
    name: film ? 'prepare_motion_storyboard' : p.tool,
    description: film
      ? 'Validate a short storyboard and return its JSON and timed captions for the local Fieldwork WebM renderer.'
      : 'Validate a proposed catalog entry. Returns the normalized handoff and checks; saves nothing.',
    inputSchema: spec,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  };
  const versions = ['2025-11-25', '2025-06-18', '2025-03-26'];
  let initialized = false;
  const send = (id, body) =>
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, ...body }) + '\n');
  const error = (id, code, message) => send(id, { error: { code, message } });
  function receive(line) {
    let req;
    try {
      req = JSON.parse(line);
    } catch {
      return error(null, -32700, 'Invalid JSON');
    }
    if (!req || req.jsonrpc !== '2.0' || typeof req.method !== 'string')
      return error(null, -32600, 'Invalid request');
    if (!Object.hasOwn(req, 'id')) return; // Notifications receive no response.
    const { id, method, params } = req;
    if (typeof id !== 'string' && !Number.isSafeInteger(id))
      return error(null, -32600, 'Invalid request ID');
    if (method === 'initialize') {
      const asked = params?.protocolVersion;
      if (typeof asked !== 'string') return error(id, -32602, 'Missing protocol version');
      initialized = true;
      return send(id, {
        result: {
          protocolVersion: versions.includes(asked) ? asked : versions[0],
          capabilities: { tools: {} },
          serverInfo: { name: 'fieldwork-' + game.meta.kind, version: '1.0.0' },
          instructions: game.policy,
        },
      });
    }
    if (method === 'ping') return send(id, { result: {} });
    if (!initialized) return error(id, -32600, 'Initialize the local tool first');
    if (method === 'tools/list') return send(id, { result: { tools: [tool] } });
    if (method !== 'tools/call') return error(id, -32601, 'Method not supported');
    if (params?.name !== tool.name) return error(id, -32602, 'Unknown tool');
    const input = params.arguments,
      report = game.inspect(input);
    const value = report.ok
      ? film
        ? {
            storyboard: input,
            captions: game.subtitles(input),
            next: 'Paste storyboard JSON into index.html and choose Render video.',
          }
        : { entry: input, checks: report.checks }
      : { checks: report.checks };
    return send(id, {
      result: {
        isError: !report.ok,
        content: [{ type: 'text', text: JSON.stringify(value) }],
      },
    });
  }
  // JSON-RPC over newline-delimited stdio with bounded buffering. Never log the input.
  const limit = 65536;
  let pending = '',
    discard = false;
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    let start = 0;
    for (let i = 0; i <= chunk.length; i++) {
      const end = i === chunk.length;
      if (!end && chunk[i] !== '\n') continue;
      if (!discard) {
        const part = chunk.slice(start, i);
        if (Buffer.byteLength(pending) + Buffer.byteLength(part) > limit) {
          pending = '';
          discard = true;
          error(null, -32600, 'Request too large');
        } else pending += part;
      }
      if (!end) {
        if (!discard && pending.trim()) receive(pending);
        pending = '';
        discard = false;
      }
      start = i + 1;
    }
  });
}
