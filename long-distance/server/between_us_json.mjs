export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export function json(res, status, value) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(value));
}
export function fail(status, message) {
  throw new HttpError(status, message);
}

export async function body(req, max = 8192) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json')
    fail(415, 'Send JSON.');
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > max) fail(413, 'Message too large.');
    chunks.push(chunk);
  }
  let parsed;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    fail(400, 'Invalid JSON.');
  }
  if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object')
    fail(400, 'Expected an object.');
  return parsed;
}
