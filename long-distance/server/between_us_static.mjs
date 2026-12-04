const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  webp: 'image/webp',
};
const folders = new Set([
  'shared',
  'second-line',
  'mixtape',
  'petal-diary',
  'red-letter-days',
  'pocket-album',
  'open-when',
  'date-night',
  'halfway-home',
  'common-hours',
  'counterpart-cafe',
  'sidewalk-post',
  'lantern-relay',
]);
export function asset(raw) {
  const path = raw.split('?')[0];
  if (!/^\/(?:[a-z0-9_-]+\/)*(?:[a-z0-9_-]+\.[a-z0-9]+)?$/i.test(path)) return null;
  const name = path.slice(1) + (path.endsWith('/') ? 'index.html' : '');
  const parts = name.split('/');
  if (parts.length === 1 && !['index.html', 'between_us_hub.mjs'].includes(name))
    return null;
  if (parts.length > 1 && !folders.has(parts[0])) return null;
  const type = types[name.split('.').pop()];
  return type ? { name, type } : null;
}

export function canonicalDirectory(raw) {
  const [pathname, ...query] = raw.split('?');
  if (!/^\/[a-z-]+$/.test(pathname)) return null;
  const slug = pathname.slice(1);
  if (slug === 'shared' || !folders.has(slug)) return null;
  return pathname + '/' + (query.length ? '?' + query.join('?') : '');
}
