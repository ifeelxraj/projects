import { site } from './between_us_site.mjs';
import { asset } from './between_us_static.mjs';

const files = new Set(
  [
    'device.html',
    'device.mjs',
    'wire.mjs',
    'player.mjs',
    'provider_loader.mjs',
    'youtube.mjs',
    'spotify.mjs',
    'sync.mjs',
    'timeline.mjs',
  ].map((name) => 'mixtape/mixtape_' + name),
);
export function deviceSite(req, res) {
  if (files.has(asset(req.url)?.name)) return site(req, res);
  res.writeHead(404, { 'Cache-Control': 'no-store' });
  res.end('Playback device host only.');
}
