import { Rooms } from './mixtape_rooms.mjs';
import { body, json, fail } from './between_us_json.mjs';
import { creationGate } from './mixtape_rate.mjs';

export function roomApi(rooms = new Rooms(), allow = creationGate()) {
  return async (req, res) => {
    if (req.headers['sec-fetch-site'] === 'cross-site' && req.url.startsWith('/api/rooms'))
      fail(403, 'Open the room on its own site.');
    if (req.url === '/api/rooms' && req.method === 'POST') {
      if (!allow(req.socket.remoteAddress)) fail(429, 'Too many new rooms. Wait a minute.');
      await body(req);
      const invite = rooms.create();
      json(res, 201, { ...invite, ...rooms.snapshot(invite.id, invite.key) });
      return true;
    }
    const match = /^\/api\/rooms\/([A-Za-z0-9_-]{12})$/.exec(req.url);
    if (!match) return false;
    const id = match[1],
      key = /^Bearer ([A-Za-z0-9_-]{32})$/.exec(req.headers.authorization || '')?.[1];
    if (req.method === 'GET')
      json(res, 200, rooms.snapshot(id, key, req.headers['x-listener']));
    else if (req.method === 'POST') {
      const m = await body(req);
      json(res, 200, rooms.apply(id, key, m.revision, m.action));
    } else if (req.method === 'DELETE') {
      rooms.close(id, key);
      json(res, 200, { closed: true });
    } else fail(405, 'Unsupported room method.');
    return true;
  };
}
