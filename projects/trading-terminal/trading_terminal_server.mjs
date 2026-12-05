import { StudyService } from './trading_terminal_study_service.mjs';
import { FieldbookStore } from './trading_terminal_fieldbook_store.mjs';
import { question, grade } from './trading_terminal_fieldbook_lesson.mjs';
import { BOOKS, PER_BOOK } from './public/shared/tapehouse_books.mjs';
import { createServer } from 'node:http';
import { readFile, mkdir, chmod } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DeskStore, DeskError } from '../free-demo-account/demo_account_store.mjs';
import { sheet, view, change } from './trading_terminal_desk.mjs';
import { fillsCSV } from './trading_terminal_exchange.mjs';
import { START, instrument } from '../stock-market/stock_market_tape.mjs';
const dir = dirname(fileURLToPath(import.meta.url)),
  root = dirname(dir);
const pages = ['trading-terminal', 'stock-market', 'finance', 'free-demo-account'];
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
};
function send(res, status, data, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type });
  res.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
}
async function body(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json')
    throw new DeskError(415, 'Send JSON only.');
  let chunks = [],
    n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > 8192) throw new DeskError(413, 'Request exceeds 8 KiB.');
    chunks.push(c);
  }
  try {
    const a = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!a || typeof a !== 'object' || Array.isArray(a)) throw Error();
    return a;
  } catch {
    throw new DeskError(400, 'Invalid JSON command.');
  }
}
function staticFile(path) {
  if (path === '/labs' || path === '/labs/')
    return join(dir, 'public', 'shared', 'tapehouse_studies.html');
  if (path === '/practice/' || path === '/practice')
    return join(dir, 'public', 'shared', 'tapehouse_fieldbook.html');
  if (path === '/favicon.ico') return join(dir, 'public', 'shared', 'tapehouse_mark.svg');
  if (path === '/finance/finance_runway.mjs')
    return join(root, 'finance', 'finance_runway.mjs');
  const m =
    /^\/(trading-terminal|stock-market|finance|free-demo-account|shared)\/(?:([a-z][a-z0-9_-]*\.(?:mjs|css|html|svg)))?$/.exec(
      path,
    );
  if (!m) return null;
  if (m[1] === 'shared') return m[2] ? join(dir, 'public', 'shared', m[2]) : null;
  return join(root, m[1], 'public', m[2] || 'index.html');
}
export function handler(store) {
  const studies = new StudyService();
  const library = new FieldbookStore();
  let windowStart = Date.now(),
    created = 0;
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-src 'none'",
    );
    try {
      const url = new URL(req.url, 'http://paper.invalid'),
        p = url.pathname,
        key = req.headers['x-tapehouse-key'];
      if (p === '/api/health' && req.method === 'GET')
        return send(res, 200, { service: 'Tapehouse', mode: 'paper' });
      if (p === '/api/studies' && req.method === 'GET')
        return send(res, 200, studies.index());
      const trial = /^\/api\/studies\/([A-Z]-\d{4})(\/compare)?$/.exec(p);
      if (trial) {
        if (req.method !== (trial[2] ? 'POST' : 'GET'))
          throw new DeskError(405, 'Unsupported scenario method.');
        let inputs;
        if (trial[2]) {
          const x = await body(req);
          if (Object.keys(x).join(',') !== 'inputs')
            throw new DeskError(400, 'Supply only experiment inputs.');
          inputs = x.inputs;
        }
        return send(res, 200, await studies.evaluate(trial[1], inputs));
      }
      if (p === '/api/fieldbook' && req.method === 'GET')
        return send(res, 200, {
          books: BOOKS,
          perBook: PER_BOOK,
          total: BOOKS.length * PER_BOOK,
        });
      const lesson = /^\/api\/fieldbook\/([FMTA]-\d{4})(\/grade)?$/.exec(p);
      if (lesson) {
        if ((lesson[2] ? 'POST' : 'GET') !== req.method)
          throw new DeskError(405, 'Unsupported practice method.');
        const c = await library.get(lesson[1]);
        if (!lesson[2]) return send(res, 200, question(c));
        const payload = await body(req);
        if (Object.keys(payload).join(',') !== 'answer')
          throw new DeskError(400, 'Provide only an answer or null to reveal.');
        return send(res, 200, grade(c, payload.answer));
      }
      if (p.startsWith('/api/')) {
        const symbol = url.searchParams.get('symbol') ?? 'VYRA';
        instrument(symbol);
        if (p === '/api/view' && req.method === 'GET') {
          const t = url.searchParams.get('minute');
          return send(
            res,
            200,
            view(
              key ? store.read(key) : null,
              symbol,
              url.searchParams.get('scene') ?? 'rotation',
              t === null ? START : Number(t),
            ),
          );
        }
        if (p === '/api/fills.csv' && req.method === 'GET') {
          const d = store.read(key);
          res.setHeader(
            'Content-Disposition',
            'attachment; filename="tapehouse-fills.csv"',
          );
          return send(res, 200, fillsCSV(d.sheet.exchange), 'text/csv; charset=utf-8');
        }
        if (p === '/api/accounts' && req.method === 'POST') {
          const a = await body(req);
          if (Object.keys(a).sort().join(',') !== 'alias,scene')
            throw new DeskError(400, 'Provide only a desk alias and scenario.');
          if (Date.now() - windowStart > 600000) {
            windowStart = Date.now();
            created = 0;
          }
          if (created >= 100)
            throw new DeskError(429, 'Demo registration is busy. Try again later.');
          const r = store.create(a.alias, sheet(a.scene));
          created++;
          return send(res, 201, { key: r.key, state: view(r.desk, symbol) });
        }
        if (p === '/api/change' && req.method === 'POST') {
          const a = await body(req);
          if (Object.keys(a).sort().join(',') !== 'action,nonce,version')
            throw new DeskError(400, 'Invalid desk request.');
          return send(
            res,
            200,
            view(store.change(key, a.version, a.nonce, a.action, change), symbol),
          );
        }
        throw new DeskError(404, 'Unknown paper API route.');
      }
      if (!['GET', 'HEAD'].includes(req.method))
        throw new DeskError(405, 'Read-only page.');
      if (p === '/' || pages.includes(p.slice(1))) {
        res.writeHead(302, {
          Location: p === '/' ? '/trading-terminal/' : p + '/' + url.search,
        });
        return res.end();
      }
      const file = staticFile(p);
      if (!file) throw new DeskError(404, 'Not found.');
      const bytes = await readFile(file);
      res.writeHead(200, {
        'Content-Type': types[file.split('.').pop()],
        'Content-Length': bytes.length,
      });
      res.end(req.method === 'HEAD' ? undefined : bytes);
    } catch (e) {
      const status = e.status ?? (e.code === 'ENOENT' ? 404 : e.code ? 500 : 400);
      send(res, status, {
        error:
          status === 500
            ? 'Paper service unavailable.'
            : status === 404
              ? 'Not found.'
              : e.message,
      });
    }
  };
}
export async function serve({ host = process.env.TAPEHOUSE_HOST || '0.0.0.0' } = {}) {
  if (!['127.0.0.1', '0.0.0.0'].includes(host))
    throw Error('TAPEHOUSE_HOST must be 127.0.0.1 or 0.0.0.0.');
  const port = Number(process.env.PORT || 4310),
    file = resolve(process.env.TAPEHOUSE_DB || join(dir, 'build', 'tapehouse.sqlite'));
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT');
  process.umask(0o077);
  await mkdir(dirname(file), { recursive: true });
  const store = new DeskStore(file);
  await chmod(file, 0o600);
  const server = createServer(handler(store));
  server.requestTimeout = 12000;
  try {
    await new Promise((ok, fail) => {
      server.once('error', fail);
      server.listen(port, host, ok);
    });
  } catch (e) {
    store.close();
    throw e;
  }
  console.log(`Tapehouse paper exchange listening on ${host}:${port}`);
  server.once('close', () => store.close());
  const stop = () => {
    server.close();
    server.closeIdleConnections();
  };
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, stop);
  return server;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url)
  await serve();
