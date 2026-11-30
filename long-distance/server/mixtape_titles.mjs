import { parseTrack } from '../mixtape/mixtape_track.mjs';

const endpoints = {
  youtube: 'https://www.youtube.com/oembed',
  spotify: 'https://open.spotify.com/oembed',
};
const maxBytes = 32768;

async function fetchTitle(track, send) {
  // Never fetch a pasted URL or an oEmbed discovery/redirect/thumbnail URL. Only
  // a normalized, public media identifier goes to its provider's fixed endpoint.
  const endpoint = new URL(endpoints[track.provider]);
  endpoint.searchParams.set('url', track.url);
  endpoint.searchParams.set('format', 'json');
  const response = await send(endpoint, {
    headers: { Accept: 'application/json' },
    redirect: 'error',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(3000),
  });
  if (
    !response.ok ||
    !response.body ||
    Number(response.headers.get('content-length')) > maxBytes
  ) {
    await response.body?.cancel();
    return null;
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    if (bytes > maxBytes) return null;
    chunks.push(chunk);
  }
  const { title } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (typeof title !== 'string') return null;
  const text = title
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\s]+/gu, ' ')
    .trim();
  if (!text || /^https?:\/\/\S+$/i.test(text)) return null;
  return [...text].slice(0, 160).join('');
}

// Bound both retained public titles and outstanding work. Closed, private and
// offline tracks still get a usable queue entry, not a failed Add operation.
export function titleLookup(send = globalThis.fetch) {
  const cache = new Map(),
    pending = new Map();
  return async (url) => {
    const track = parseTrack(url),
      key = track.url,
      hit = cache.get(key);
    if (hit && hit.until > Date.now()) return hit.title;
    if (pending.has(key)) return pending.get(key);
    if (pending.size >= 8) return null;
    const operation = fetchTitle(track, send)
      .catch(() => null)
      .then((title) => {
        cache.delete(key);
        if (cache.size >= 256) cache.delete(cache.keys().next().value);
        cache.set(key, { title, until: Date.now() + (title ? 900000 : 30000) });
        return title;
      })
      .finally(() => pending.delete(key));
    pending.set(key, operation);
    return operation;
  };
}
