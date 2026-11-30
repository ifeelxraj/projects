import { site } from './between_us_site.mjs';
import { json, HttpError } from './between_us_json.mjs';

export function app(api = async () => false, playerOrigin = null) {
  return async (req, res) => {
    try {
      if (req.url === '/api/player-host' && req.method === 'GET')
        return json(res, 200, { origin: playerOrigin });
      if (req.url === '/api/health' && req.method === 'GET')
        return json(res, 200, { service: 'Between Us', ok: true });
      if (req.url.startsWith('/api/')) {
        if (!(await api(req, res))) json(res, 404, { error: 'Unknown endpoint.' });
        return;
      }
      await site(req, res, playerOrigin);
    } catch (e) {
      if (!res.headersSent)
        json(res, e instanceof HttpError ? e.status : 500, {
          error: e instanceof HttpError ? e.message : 'Service unavailable.',
        });
      else res.end();
    }
  };
}
