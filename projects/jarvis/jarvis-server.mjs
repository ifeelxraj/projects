/** Small static server. Only /ask (when explicitly configured) talks to a model, on loopback. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const PUBLIC = new URL('./public/', import.meta.url);
const FILES = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ...['jarvis-app', 'jarvis-backup', 'jarvis-backup-view', 'jarvis-engine', 'jarvis-math', 'jarvis-planner', 'jarvis-state'].map((n) => [
    `/${n}.mjs`,
    [`${n}.mjs`, 'text/javascript; charset=utf-8'],
  ]),
  ['/jarvis-console.css', ['jarvis-console.css', 'text/css; charset=utf-8']],
  ...['jarvis-core', 'jarvis-mark'].map((n) => [`/${n}.svg`, [`${n}.svg`, 'image/svg+xml']]),
]);
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);
const HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'",
};

function json(res, status, obj) {
  res.writeHead(status, { ...HEADERS, 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}
function localClient(req) {
  try {
    const base = new URL('http://' + req.headers.host);
    return (
      LOOPBACK.has(base.hostname) &&
      !base.username &&
      !base.password &&
      req.headers.origin === base.origin &&
      ['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
    );
  } catch {
    return false;
  }
}
async function limitedJson(req) {
  let n = 0;
  const chunks = [];
  for await (const c of req) {
    n += c.length;
    if (n > 8192) throw new Error('Request is too large.');
    chunks.push(c);
  }
  const doc = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (
    !doc ||
    typeof doc.question !== 'string' ||
    Object.keys(doc).length !== 1 ||
    !doc.question.trim() ||
    doc.question.length > 1200
  )
    throw new Error('Use one question of at most 1,200 characters.');
  return doc.question.trim();
}
async function modelText(response) {
  if (!response.ok || !response.body) throw new Error('Local model unavailable');
  let size = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 131072) throw new Error('Answer too large');
    chunks.push(chunk);
  }
  const answer = JSON.parse(Buffer.concat(chunks).toString('utf8')).message?.content;
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('Empty local response');
  return answer.trim().slice(0, 6000);
}

export function makeServer({ model = '', host = '127.0.0.1', fetcher = globalThis.fetch } = {}) {
  if (model && !LOOPBACK.has(host))
    throw new Error(
      'Local-model mode requires a loopback host. Disable JARVIS_MODEL for a shared preview.',
    );
  const server = createServer(async (req, res) => {
    try {
      const path = (req.url || '').split('?')[0];
      if (path === '/api/status' && req.method === 'GET')
        return json(res, 200, { localSkills: true, modelEnabled: Boolean(model) });
      if (path === '/api/ask' && req.method === 'POST') {
        if (!model)
          return json(res, 503, { error: 'Local model is off. Built-in commands still work.' });
        if (!localClient(req))
          return json(res, 403, { error: 'Use the desk on its local loopback origin.' });
        if ((req.headers['content-type'] || '').split(';')[0].trim() !== 'application/json')
          return json(res, 415, { error: 'Expected JSON.' });
        if (Number(req.headers['content-length']) > 8192)
          return json(res, 413, { error: 'Request is too large.' });
        let question;
        try {
          question = await limitedJson(req);
        } catch {
          return json(res, 400, { error: 'Invalid or oversized question.' });
        }
        try {
          const upstream = await fetcher('http://127.0.0.1:11434/api/chat', {
            method: 'POST',
            redirect: 'error',
            signal: AbortSignal.timeout(45000),
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model,
              stream: false,
              messages: [
                {
                  role: 'system',
                  content:
                    'You are Jarvis, a local desk assistant. Answer the question directly. You do not have access to the desk, files, accounts, tools, or the internet. Never claim to have taken an action.',
                },
                { role: 'user', content: question },
              ],
              options: { num_predict: 400 },
            }),
          });
          return json(res, 200, { answer: await modelText(upstream) });
        } catch {
          return json(res, 502, {
            error: 'Could not get a reply. Check the local Ollama service and installed model.',
          });
        }
      }
      if (req.method !== 'GET' && req.method !== 'HEAD')
        return json(res, 405, { error: 'Method not available.' });
      const asset = FILES.get(path);
      if (!asset) return json(res, 404, { error: 'Not found.' });
      const bytes = await readFile(new URL(asset[0], PUBLIC));
      res.writeHead(200, { ...HEADERS, 'Content-Type': asset[1], 'Content-Length': bytes.length });
      res.end(req.method === 'HEAD' ? undefined : bytes);
    } catch {
      if (!res.headersSent && !res.destroyed) json(res, 500, { error: 'Desk unavailable.' });
      else res.end();
    }
  });
  server.requestTimeout = 55000;
  server.headersTimeout = 12000;
  return server;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const host = process.env.HOST || '127.0.0.1',
    port = Number(process.env.PORT || 4400);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Set PORT to a valid port.');
  const server = makeServer({ host, model: process.env.JARVIS_MODEL?.trim() || '' });
  server.listen(port, host, () =>
    console.log(
      `Jarvis desk listening on ${host}:${port}. ${process.env.JARVIS_MODEL ? 'Local model enabled.' : 'Built-in skills; no model connection.'}`,
    ),
  );
}
