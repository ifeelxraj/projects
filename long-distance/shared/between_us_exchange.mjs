export function encodeCard(value) {
  const data = new TextEncoder().encode(JSON.stringify(value));
  if (data.length > 4096) throw new Error('This postcard is too long for a link.');
  return btoa(String.fromCharCode(...data))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}
export function decodeCard(token) {
  if (typeof token !== 'string' || token.length > 5500 || !/^[A-Za-z0-9_-]+$/.test(token))
    throw new Error('Invalid postcard link.');
  try {
    return JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(
        Uint8Array.from(atob(token.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
          c.charCodeAt(0),
        ),
      ),
    );
  } catch {
    throw new Error('Unreadable postcard link.');
  }
}
