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
