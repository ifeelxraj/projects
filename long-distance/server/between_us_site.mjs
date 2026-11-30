import { readFile } from 'node:fs/promises';
import { asset, canonicalDirectory } from './between_us_static.mjs';

const root = new URL('../', import.meta.url);
export async function site(req, res, playerOrigin = null) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  const canonical = canonicalDirectory(req.url);
  if (canonical) {
    res.writeHead(308, { Location: canonical });
    return res.end();
  }
  const file = asset(req.url);
  // Revalidate unversioned room modules on reload after a preview deployment.
  if (file?.name.startsWith('mixtape/') && /\.(?:html|mjs)$/.test(file.name))
    res.setHeader('Cache-Control', 'no-cache');
  if (file?.name === 'mixtape/mixtape_device.html')
    res.setHeader('Referrer-Policy', 'origin');
  else if (file?.name.endsWith('.html')) {
    const room = file.name === 'mixtape/index.html';
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self'",
        "img-src 'self' data:",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        'connect-src ' + (room ? "'self'" : "'none'"),
        'frame-src ' +
          (room ? ["'self'", playerOrigin].filter(Boolean).join(' ') : "'none'"),
      ].join('; '),
    );
  }
  if (file) {
    try {
      const bytes = await readFile(new URL(file.name, root));
      res.writeHead(200, { 'Content-Type': file.type, 'Content-Length': bytes.length });
      return res.end(req.method === 'HEAD' ? undefined : bytes);
    } catch (err) {
      if (err.code !== 'ENOENT' && err.code !== 'ENOTDIR') {
        res.writeHead(500);
        return res.end('Unavailable');
      }
    }
  }
  res.writeHead(404);
  res.end('Not found');
}
