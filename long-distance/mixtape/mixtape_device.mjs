import { playerDock } from './mixtape_player.mjs';
import { publicSong, publicClock } from './mixtape_wire.mjs';

// The parent transfers one port. Other windows and later handshake messages cannot replace it.
let connected = false;
window.addEventListener('message', (e) => {
  if (
    connected ||
    window === parent ||
    e.source !== parent ||
    e.data !== 'between-us-player-v1' ||
    e.ports.length !== 1
  )
    return;
  connected = true;
  const port = e.ports[0];
  const report = (text, error = false) => port.postMessage({ text, error });
  const dock = playerDock(document.querySelector('#media'), report);
  port.onmessage = ({ data: m }) => {
    try {
      if (m.kind === 'mount') dock.enable(publicSong(m.song));
      else if (m.kind === 'tick' && Number.isFinite(m.now))
        dock.update(publicSong(m.song), publicClock(m.clock), m.now, m.force === true);
    } catch {
      report('Invalid media device update.', true);
    }
  };
  window.addEventListener(
    'pagehide',
    () => {
      dock.disable();
      port.close();
    },
    { once: true },
  );
});
