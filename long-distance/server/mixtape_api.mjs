import { Rooms } from './mixtape_rooms.mjs';
import { body, json, fail } from './between_us_json.mjs';
import { creationGate } from './mixtape_rate.mjs';
import { PlaylistLibrary } from './mixtape_library.mjs';

export function roomApi(
  rooms = new Rooms(),
  allow = creationGate(),
  library = new PlaylistLibrary(),
) {
  const allowJoin = creationGate({ limit: 60 });
  return async (req, res) => {
    if (req.url.split('?')[0] === '/api/spotify/callback' && req.method === 'GET') {
      await library.callback(req, res, rooms);
      return true;
    }
    if (req.headers['sec-fetch-site'] === 'cross-site' && req.url.startsWith('/api/rooms'))
      fail(403, 'Open the room on its own site.');
    if (req.url === '/api/rooms' && req.method === 'POST') {
      if (!allow(req.socket.remoteAddress)) fail(429, 'Too many new rooms. Wait a minute.');
      const settings = await body(req);
      // An already-open old tab would copy its create-response `key` into a share link.
      // Fail closed across upgrades; never serialize the host credential under that name.
      if ('listener' in settings)
        fail(409, 'Reload Mixtape before creating a hosted room.');
      const {
        id,
        key: hostKey,
        inviteKey,
      } = rooms.create(settings.name, settings.guestLimit);
      json(res, 201, { id, hostKey, inviteKey, ...rooms.snapshot(id, hostKey) });
      return true;
    }
    const match = /^\/api\/rooms\/([A-Za-z0-9_-]{12})(\/session)?$/.exec(req.url);
    if (!match) return false;
    const id = match[1];
    if (match[2]) {
      if (req.method !== 'POST') fail(405, 'Use POST for a room session.');
      const m = await body(req),
        { op, key, revision, action } = m;
      let out;
      switch (op) {
        case 'request':
          if (!allowJoin(req.socket.remoteAddress))
            fail(429, 'Too many join requests. Wait a minute.');
          out = rooms.request(id, key, m.name);
          break;
        case 'admission':
          out = rooms.admission(id, key);
          break;
        case 'admit':
        case 'decline':
          out = rooms.decide(id, key, m.target, op === 'admit');
          break;
        case 'remove-guest':
          rooms.leave(id, key, m.target ?? '');
          out = rooms.snapshot(id, key);
          break;
        case 'leave':
          out = rooms.leave(id, key);
          break;
        case 'read':
          out = rooms.snapshot(id, key);
          break;
        case 'sync-check':
          out = rooms.receipt(id, key, m);
          break;
        case 'clock':
          rooms.access(id, key);
          out = { now: rooms.now() };
          break;
        case 'watch': {
          const abort = new AbortController(),
            closed = () => abort.abort();
          res.once('close', closed);
          try {
            out = await rooms.watch(id, key, m.since, abort.signal);
          } finally {
            res.off('close', closed);
          }
          if (!out) return true;
          break;
        }
        case 'title':
          out = await rooms.title(id, key, m.url);
          break;
        case 'chat':
          out = rooms.chat(id, key, m.text);
          break;
        case 'edit':
          out = await rooms.apply(id, key, revision, action);
          break;
        case 'import':
          out = rooms.import(id, key, revision, m.draftId);
          break;
        case 'library':
          out = await library.command(rooms, id, key, m, req, res);
          break;
        case 'close':
          rooms.close(id, key);
          out = { closed: true };
          break;
        default:
          fail(400, 'Unknown room operation.');
      }
      json(res, 200, out);
      return true;
    }
    // Legacy direct clients still need an ADMITTED seat, never an invitation.
    const key = /^Bearer ([A-Za-z0-9_-]{32})$/.exec(req.headers.authorization || '')?.[1];
    if (req.method === 'GET') json(res, 200, rooms.snapshot(id, key));
    else if (req.method === 'POST') {
      const m = await body(req);
      json(res, 200, await rooms.apply(id, key, m.revision, m.action));
    } else if (req.method === 'DELETE') {
      rooms.close(id, key);
      json(res, 200, { closed: true });
    } else fail(405, 'Unsupported room method.');
    return true;
  };
}
