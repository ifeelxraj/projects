export function playerOrigin(input = '') {
  if (!input) return null;
  const u = new URL(input);
  if (
    u.protocol !== 'https:' ||
    u.username ||
    u.password ||
    u.pathname !== '/' ||
    u.search ||
    u.hash
  )
    throw new Error('PLAYER_ORIGIN must be a bare HTTPS origin.');
  return u.origin;
}
