const enc = new TextEncoder(),
  dec = new TextDecoder('utf-8', { fatal: true });
const iterations = 310000;
function password(text) {
  if (typeof text !== 'string' || text.length < 12 || text.length > 256)
    throw new Error('Use a separate passphrase of 12–256 characters.');
  return enc.encode(text);
}
async function key(text, salt) {
  const raw = await crypto.subtle.importKey('raw', password(text), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', iterations, salt },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
const b64 = (a) =>
  btoa(String.fromCharCode(...a))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
function bytes(s, max) {
  if (typeof s !== 'string' || !s.length || s.length > max || !/^[A-Za-z0-9_-]+$/.test(s))
    throw new Error('Invalid sealed envelope.');
  return Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  );
}
export async function seal(token, text) {
  if (!crypto.subtle)
    throw new Error('A secure HTTPS context is required to seal letters.');
  if (typeof token !== 'string' || token.length > 5500)
    throw new Error('Letter is too long.');
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12)),
    k = await key(text, salt),
    cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(token));
  return ['v1', b64(salt), b64(iv), b64(new Uint8Array(cipher))].join('.');
}
export async function unlock(data, text) {
  if (typeof data !== 'string' || data.length > 7600)
    throw new Error('Invalid sealed envelope.');
  const [v, s, n, c, ...rest] = data.split('.');
  if (v !== 'v1' || rest.length) throw new Error('Unknown sealed envelope version.');
  const salt = bytes(s, 22),
    iv = bytes(n, 16),
    cipher = bytes(c, 7400);
  if (salt.length !== 16 || iv.length !== 12 || cipher.length < 17)
    throw new Error('Invalid sealed envelope.');
  const k = await key(text, salt);
  try {
    return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, cipher));
  } catch {
    throw new Error('Could not open the envelope. Check the passphrase and complete link.');
  }
}
