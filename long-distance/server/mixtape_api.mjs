import { Rooms } from './mixtape_rooms.mjs';
import { body, json, fail } from './between_us_json.mjs';
import { creationGate } from './mixtape_rate.mjs';

export function roomApi(rooms = new Rooms(), allow = creationGate()) {
  return async (req, res) => {
    if (req.headers['sec-fetch-site'] === 'cross-site' && req.url.startsWith('/api/rooms'))
      fail(403, 'Open the room on its own site.');
    if (req.url === '/api/rooms' && req.method === 'POST') {
      if (!allow(req.socket.remoteAddress)) fail(429, 'Too many new rooms. Wait a minute.');
      const { listener } = await body(req);
      const invite = rooms.create();
      json(res, 201, { ...invite, ...rooms.snapshot(invite.id, invite.key, listener) });
      return true;
    }
    const match = /^\/api\/rooms\/([A-Za-z0-9_-]{12})(\/session)?$/.exec(req.url);
    if (!match) return false;
    const id = match[1];
    if (match[2]) {
      if (req.method !== 'POST') fail(405, 'Use POST for a room session.');
      const { op, key, listener, revision, action } = await body(req);
      // Each operation uses the same capability check in Rooms. Never use the
      // gateway's Authorization, a cookie, an IP or the room id as proof of access.
      switch (op) {
        case 'read':
          json(res, 200, rooms.snapshot(id, key, listener));
          break;
        case 'edit':
          json(res, 200, await rooms.apply(id, key, revision, action));
          break;
        case 'close':
          rooms.close(id, key);
          json(res, 200, { closed: true });
          break;
        default:
          fail(400, 'Unknown room operation.');
      }
      return true;
    }
    // Keep the original bearer-protected endpoint for existing direct API clients.
    const key = /^Bearer ([A-Za-z0-9_-]{32})$/.exec(req.headers.authorization || '')?.[1];
    if (req.method === 'GET')
      json(res, 200, rooms.snapshot(id, key, req.headers['x-listener']));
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
