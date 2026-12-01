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
  const hear = document.querySelector('#hear-here'),
    hint = document.querySelector('#device-hint');
  const dock = playerDock(document.querySelector('#media'), (event) => {
    hear.disabled = !['blocked', 'muted', 'playing', 'starting'].includes(event.state);
    hint.textContent =
      event.state === 'blocked' || event.state === 'muted'
        ? 'Tap here, or use the provider’s own Play control below.'
        : event.state === 'ready'
          ? 'Start with Play together in the room.'
          : 'Local audio only';
    port.postMessage(event);
  });
  hear.onclick = () => dock.listenHere();
  port.onmessage = ({ data: m }) => {
    try {
      if (m.kind === 'mount') dock.enable(publicSong(m.song));
      else if (m.kind === 'tick' && Number.isFinite(m.now)) {
        // Include queued MessagePort time, even if this frame was still loading.
        const elapsed = Number.isFinite(m.sent)
          ? Math.max(0, performance.timeOrigin + performance.now() - m.sent)
          : 0;
        dock.update(
          publicSong(m.song),
          publicClock(m.clock),
          m.now + elapsed,
          m.force === true,
        );
      }
    } catch {
      port.postMessage({ state: 'error', key: null, text: 'Invalid media device update.' });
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
