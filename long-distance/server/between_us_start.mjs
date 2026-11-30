import { createServer } from 'node:http';
import { playerOrigin } from './between_us_player_host.mjs';
import { deviceSite } from './between_us_device_site.mjs';
import { roomApi } from './mixtape_api.mjs';
import { app } from './between_us_app.mjs';

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error('PORT must be 1–65535');
const server = createServer(
  process.env.PLAYER_ONLY === '1'
    ? deviceSite
    : app(roomApi(), playerOrigin(process.env.PLAYER_ORIGIN)),
);
server.listen(port, '0.0.0.0', () => console.log(`Between Us listening on port ${port}`));
for (const signal of ['SIGTERM', 'SIGINT'])
  process.once(signal, () => {
    server.close();
    server.closeIdleConnections();
  });
