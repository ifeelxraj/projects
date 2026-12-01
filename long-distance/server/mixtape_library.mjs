import { randomBytes, createHash } from 'node:crypto';
import { creationGate } from './mixtape_rate.mjs';
import { fail } from './between_us_json.mjs';
import { parsePlaylist } from '../mixtape/mixtape_playlist.mjs';
import { parseTrack } from '../mixtape/mixtape_track.mjs';

const api = 'https://api.spotify.com/v1/',
  yt = 'https://www.googleapis.com/youtube/v3/playlistItems';
const nonce = () => randomBytes(32).toString('base64url');
const clean = (s) =>
  typeof s === 'string'
    ? Array.from(s.replace(/[\s\p{Cc}\p{Cf}]+/gu, ' ').trim())
        .slice(0, 160)
        .join('')
    : '';
const callbackPath = '/api/spotify/callback';
function redirectUri(s) {
  try {
    const u = new URL(s);
    if (
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash &&
      u.pathname === callbackPath &&
      (u.protocol === 'https:' ||
        (u.protocol === 'http:' && ['127.0.0.1', '[::1]'].includes(u.hostname)))
    )
      return u;
  } catch {}
  return null;
}
async function providerJSON(send, url, options = {}) {
  let resp;
  try {
    resp = await send(url, {
      ...options,
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(4500),
    });
  } catch {
    fail(502, 'The provider did not respond. Try again later.');
  }
  if (!resp.ok) {
    await resp.body?.cancel();
    if (resp.status === 401) fail(401, 'Spotify authorization expired. Connect again.');
    if (resp.status === 429) fail(429, 'The provider is busy. Try again later.');
    if ([403, 404].includes(resp.status))
      fail(
        422,
        'Playlist unavailable. For Spotify use one you own or collaborate on; for YouTube use a public or unlisted playlist and check API quota.',
      );
    fail(502, 'The provider could not complete the request.');
  }
  try {
    let size = 0;
    const parts = [];
    for await (const chunk of resp.body) {
      size += chunk.byteLength;
      if (size > 512000) throw Error();
      parts.push(chunk);
    }
    return JSON.parse(Buffer.concat(parts));
  } catch {
    fail(502, 'The provider returned an unreadable response.');
  }
}
const cookieName = 'mixtape_spotify_flow';
// The account, access token, PKCE verifier and list of private playlists are never
// room state. OAuth is optional; the basic room and mixed-link import need no keys.
export class PlaylistLibrary {
  constructor({
    send = globalThis.fetch,
    clientId = process.env.SPOTIFY_CLIENT_ID,
    redirect = process.env.SPOTIFY_REDIRECT_URI,
    youtubeKey = process.env.YOUTUBE_API_KEY,
    now = Date.now,
  } = {}) {
    Object.assign(this, {
      send,
      clientId,
      redirect: redirectUri(redirect),
      youtubeKey,
      now,
    });
    this.flows = new Map();
    this.pending = 0;
    this.quota = creationGate({ limit: 10, now });
    this.total = creationGate({ limit: 80, now });
  }
  get configured() {
    return !!(this.clientId && this.redirect);
  }
  #purge() {
    for (const [k, f] of this.flows)
      if (f.until <= this.now() || !f.rooms.admittedMember(f.id, f.memberId))
        this.flows.delete(k);
  }
  #forget(member) {
    for (const [k, f] of this.flows) if (f.memberId === member.id) this.flows.delete(k);
    member.flow = null;
  }
  #cookie(val, age) {
    return (
      `${cookieName}=${val}; HttpOnly; SameSite=Lax; Path=${callbackPath}; Max-Age=${age}` +
      (this.redirect.protocol === 'https:' ? '; Secure' : '')
    );
  }
  connect(rooms, id, member, req, res) {
    if (!this.configured)
      fail(503, 'Set SPOTIFY_CLIENT_ID and SPOTIFY_REDIRECT_URI on the laptop first.');
    if (req.headers.origin !== this.redirect.origin)
      fail(
        422,
        'Use the exact site registered for the Spotify redirect. If the tunnel changed, update the redirect URI and restart.',
      );
    this.#purge();
    this.#forget(member);
    if (this.flows.size >= 128) fail(429, 'Too many pending connections. Try later.');
    const state = nonce(),
      verifier = nonce(),
      browser = nonce();
    member.flow = state;
    this.flows.set(state, {
      rooms,
      id,
      memberId: member.id,
      verifier,
      browser,
      until: this.now() + 300000,
    });
    res.setHeader('Set-Cookie', this.#cookie(browser, 300));
    const u = new URL('https://accounts.spotify.com/authorize');
    u.search = new URLSearchParams({
      client_id: this.clientId,
      response_type: 'code',
      redirect_uri: this.redirect.href,
      state,
      code_challenge_method: 'S256',
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      scope: 'playlist-read-private playlist-read-collaborative',
    });
    return { authorize: u.href };
  }
  async callback(req, res, rooms) {
    this.#purge();
    const q = new URLSearchParams(req.url.split('?')[1]),
      state = q.get('state'),
      f = this.flows.get(state),
      cookie = (req.headers.cookie || '')
        .split(';')
        .map((x) => x.trim())
        .find((x) => x.startsWith(cookieName + '='));
    if (!f || rooms !== f.rooms || cookie !== `${cookieName}=${f.browser}`)
      fail(
        400,
        'Connection expired or wrong browser. Start again from your listening room.',
      );
    const member = rooms.admittedMember(f.id, f.memberId);
    if (!member || member.flow !== state) fail(400, 'This connection is no longer active.');
    this.flows.delete(state);
    res.setHeader('Set-Cookie', this.#cookie('', 0));
    let outcome = 'cancelled';
    if (!q.has('error') && q.get('code') && q.get('code').length <= 4096) {
      const d = await providerJSON(this.send, 'https://accounts.spotify.com/api/token', {
        method: 'POST',
        body: new URLSearchParams({
          client_id: this.clientId,
          grant_type: 'authorization_code',
          code: q.get('code'),
          redirect_uri: this.redirect.href,
          code_verifier: f.verifier,
        }),
      });
      if (rooms.admittedMember(f.id, f.memberId) !== member || member.flow !== state)
        fail(403, 'The seat or connection has ended.');
      if (
        typeof d.access_token !== 'string' ||
        !d.access_token ||
        !Number.isFinite(d.expires_in) ||
        d.expires_in <= 0
      )
        fail(502, 'No usable Spotify authorization. Try connecting again.');
      member.spotify = {
        token: d.access_token,
        until: this.now() + Math.min(3600, d.expires_in) * 1000,
      };
      outcome = 'connected';
    }
    member.flow = null;
    res.writeHead(303, {
      Location: '/mixtape/spotify-return.html#' + outcome,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    });
    res.end();
  }
  async spotify(member, path, params) {
    const account = member.spotify;
    if (!account || account.until <= this.now())
      fail(401, 'Connect Spotify in this seat first.');
    const u = new URL(path, api);
    u.search = new URLSearchParams(params);
    try {
      return await providerJSON(this.send, u, {
        headers: { Authorization: 'Bearer ' + account.token },
      });
    } catch (e) {
      if (e.status === 401 && member.spotify === account) delete member.spotify;
      throw e;
    }
  }
  async songs(member, p, capacity, checkAccess) {
    let tracks = [],
      skipped = 0,
      nextPage,
      offset = 0,
      more = false;
    for (let page = 0; page < 3; page++) {
      checkAccess();
      let data;
      if (p.provider === 'youtube') {
        if (!this.youtubeKey)
          fail(
            503,
            'YouTube playlist import needs YOUTUBE_API_KEY on the laptop. Or paste individual song links below.',
          );
        const u = new URL(yt);
        u.search = new URLSearchParams({
          part: 'snippet,status',
          playlistId: p.id,
          maxResults: '30',
          fields:
            'nextPageToken,items(snippet(title,resourceId/videoId),status/privacyStatus)',
          ...(nextPage ? { pageToken: nextPage } : {}),
        });
        data = await providerJSON(this.send, u, {
          headers: { 'X-Goog-Api-Key': this.youtubeKey },
        });
      } else
        data = await this.spotify(member, `playlists/${p.id}/items`, {
          limit: 30,
          offset,
          fields: 'next,items(is_local,item(id,type,name,is_playable,is_local))',
        });
      if (!Array.isArray(data.items)) fail(502, 'No playlist items returned.');
      nextPage =
        typeof data.nextPageToken === 'string' && data.nextPageToken.length <= 500
          ? data.nextPageToken
          : null;
      more = p.provider === 'spotify' ? !!data.next : !!nextPage;
      for (const [idx, entry] of data.items.entries()) {
        let track;
        if (p.provider === 'youtube') {
          const id = entry?.snippet?.resourceId?.videoId,
            label = clean(entry?.snippet?.title);
          if (
            /^[A-Za-z0-9_-]{11}$/.test(id || '') &&
            label &&
            entry?.status?.privacyStatus !== 'private' &&
            !['Deleted video', 'Private video'].includes(label)
          )
            track = { url: 'https://www.youtube.com/watch?v=' + id, label };
        } else {
          const s = entry?.item;
          if (
            !entry?.is_local &&
            s?.type === 'track' &&
            !s.is_local &&
            s.is_playable !== false &&
            /^[A-Za-z0-9]{22}$/.test(s.id || '') &&
            clean(s.name)
          )
            track = { url: 'https://open.spotify.com/track/' + s.id, label: clean(s.name) };
        }
        if (track) tracks.push(track);
        else skipped++;
        if (tracks.length === capacity)
          return {
            tracks,
            summary: { skipped, more: more || idx + 1 < data.items.length },
          };
      }
      if (!more || !data.items.length) break;
      offset += data.items.length;
    }
    return { tracks, summary: { skipped, more } };
  }
  async command(rooms, id, key, m, req, res) {
    const { r, member } = rooms.access(id, key);
    if (member.spotify?.until <= this.now()) delete member.spotify;
    if (m.cmd === 'status')
      return {
        spotify: this.configured,
        youtube: !!this.youtubeKey,
        connected: !!member.spotify,
      };
    if (m.cmd === 'connect') return this.connect(rooms, id, member, req, res);
    if (m.cmd === 'disconnect') {
      delete member.spotify;
      delete member.draft;
      this.#forget(member);
      return { disconnected: true };
    }
    if (this.pending >= 12 || member.importing)
      fail(429, 'A library request is in progress. Try again shortly.');
    if (!this.quota(member.id) || !this.total('library'))
      fail(429, 'Library request limit reached. Try in a minute.');
    member.importing = true;
    this.pending++;
    const account = member.spotify;
    try {
      if (m.cmd === 'playlists') {
        const offset = m.offset ?? 0;
        if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000)
          fail(422, 'Invalid playlist page.');
        const d = await this.spotify(member, 'me/playlists', { limit: 20, offset });
        rooms.access(id, key);
        if (account !== member.spotify) fail(401, 'Reconnect Spotify.');
        const items = Array.isArray(d.items) ? d.items : [];
        return {
          items: items
            .filter((p) => p && /^[A-Za-z0-9]{22}$/.test(p.id) && clean(p.name))
            .map((p) => ({ id: p.id, name: clean(p.name) })),
          next: d.next && items.length ? offset + items.length : null,
        };
      }
      if (!['preview', 'links'].includes(m.cmd)) fail(400, 'Unknown library operation.');
      const capacity = 30 - r.state.queue.length;
      if (capacity <= 0) fail(409, 'Your queue is full.');
      let result;
      if (m.cmd === 'links') {
        if (!Array.isArray(m.links) || !m.links.length || m.links.length > 30)
          fail(422, 'Paste 1–30 individual song links, one per line.');
        let all;
        try {
          all = m.links.map(parseTrack);
        } catch (e) {
          fail(422, e.message);
        }
        const tracks = [];
        for (let i = 0; i < Math.min(all.length, capacity); i += 6) {
          rooms.access(id, key);
          tracks.push(
            ...(await Promise.all(
              all.slice(i, Math.min(i + 6, capacity)).map(async (t) => {
                const title = await rooms.lookupTitle(t.url);
                return {
                  url: t.url,
                  label:
                    title || (t.provider === 'youtube' ? 'YouTube song' : 'Spotify track'),
                  titleUnavailable: !title,
                };
              }),
            )),
          );
        }
        result = { tracks, summary: { skipped: 0, more: all.length > capacity } };
      } else {
        let p;
        try {
          p = parsePlaylist(m.url);
        } catch (e) {
          fail(422, e.message);
        }
        const checkAccess = () => {
          rooms.access(id, key);
          if (p.provider === 'spotify' && account !== member.spotify)
            fail(401, 'Reconnect Spotify.');
        };
        result = await this.songs(member, p, capacity, checkAccess);
        checkAccess();
      }
      return rooms.stage(id, key, result.tracks, result.summary);
    } finally {
      member.importing = false;
      this.pending--;
    }
  }
}
