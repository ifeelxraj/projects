globalThis.NightGame = (() => {
"use strict";
const meta = {"format": 2, "day": "2026-12-06", "kind": "claude-tools", "name": "Quartz Tool Contract Bench", "purpose": "Build a Claude-compatible tool definition and test example inputs against its JSON schema locally. Export a prompt pack or expose the validator as a read-only Claude tool. No model call or account is required.", "question": "Which proposed tool input conforms to the published contract?", "label": "Claude tool development", "rules": {"tool": "record_exhibit", "task": "an exhibit label", "text": "caption", "qty": "display_days", "category": "medium", "choices": ["paper", "print", "textile"], "minText": 7, "maxText": 59, "minQty": 7, "maxQty": 561}, "fingerprint": "ead803301009a331d2e5f282b3ff97c7d16908adb9b3a2c4209a098c45c213ae"};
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

const policy = `Tool: ${p.tool}. Exactly three fields: ${p.text} (${p.minText}–${p.maxText} characters), ${p.qty} (integer ${p.minQty}–${p.maxQty}), ${p.category} (${p.choices.join(' / ')}). Extra keys are not accepted.`;
function toolPack(source) {
  word(source, 4000);
  const properties = {
    [p.text]: { type: 'string', minLength: p.minText, maxLength: p.maxText },
    [p.qty]: { type: 'integer', minimum: p.minQty, maximum: p.maxQty },
    [p.category]: { type: 'string', enum: [...p.choices] },
  };
  return {
    system:
      'Extract only facts explicitly present in the supplied catalog note. Ask for missing required facts rather than guessing.',
    messages: [{ role: 'user', content: source }],
    tools: [
      {
        name: p.tool,
        description: `Prepare a structured entry for ${p.task}.`,
        input_schema: {
          type: 'object',
          properties,
          required: Object.keys(properties),
          additionalProperties: false,
        },
      },
    ],
  };
}
function evaluateRecord(d) {
  const text = d[p.text],
    qty = d[p.qty],
    cat = d[p.category];
  const len = typeof text === 'string' ? [...text].length : -1;
  return [
    check(
      'keys',
      'Exact keys',
      Object.keys(d).length === 3 &&
        [p.text, p.qty, p.category].every((k) => Object.hasOwn(d, k)),
      `Required: ${p.text}, ${p.qty}, ${p.category}`,
    ),
    check(
      'text',
      'Text length',
      len >= p.minText && len <= p.maxText,
      `${len < 0 ? 'Not a string' : len + ' Unicode characters'}`,
    ),
    check(
      'quantity',
      'Integer bounds',
      Number.isInteger(qty) && qty >= p.minQty && qty <= p.maxQty,
      `${p.minQty}–${p.maxQty} inclusive`,
    ),
    check('category', 'Allowed category', p.choices.includes(cat), p.choices.join(' / ')),
  ];
}

return {meta,inspect,policy, toolPack};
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
