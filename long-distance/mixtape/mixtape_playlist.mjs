// Accept provider identifiers, never an arbitrary fetch URL or a provider pagination URL.
export function parsePlaylist(text) {
  let u;
  try {
    u = new URL(text);
  } catch {}
  if (u?.protocol === 'https:' && !u.port && !u.username && !u.password) {
    const sp = /^\/(?:intl-[a-z]{2}\/)?playlist\/([a-zA-Z0-9]{22})\/?$/.exec(u.pathname);
    if (u.hostname === 'open.spotify.com' && sp) return { provider: 'spotify', id: sp[1] };
    if (
      ['www.youtube.com', 'youtube.com', 'music.youtube.com', 'm.youtube.com'].includes(
        u.hostname,
      ) &&
      ['/playlist', '/watch'].includes(u.pathname)
    ) {
      const id = u.searchParams.get('list');
      if (/^[A-Za-z0-9_-]{10,100}$/.test(id || '')) return { provider: 'youtube', id };
    }
  }
  throw Error('Paste a Spotify playlist or YouTube playlist link, not a single track.');
}
