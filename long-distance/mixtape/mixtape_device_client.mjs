import { publicSong, publicClock, deviceStatus } from './mixtape_wire.mjs';

export function deviceClient(host, report, getOrigin = async () => location.origin) {
  let frame,
    port,
    epoch = 0,
    latest = null,
    active = false,
    watchdog;
  function disable() {
    epoch++;
    active = false;
    clearTimeout(watchdog);
    port?.close();
    frame?.remove();
    frame = null;
    port = null;
    latest = null;
  }
  return {
    disable,
    async enable(song) {
      disable();
      active = true;
      const my = epoch;
      const unavailable = () => {
        if (my === epoch)
          report({
            state: 'error',
            key: latest?.song?.key || song.key,
            duration: null,
            text: 'Player could not connect. Retry this player or open the song on its provider.',
          });
      };
      try {
        const origin = await getOrigin();
        if (epoch !== my) return;
        frame = document.createElement('iframe');
        frame.title = 'Consented music player';
        frame.allow = 'autoplay; encrypted-media; fullscreen';
        frame.referrerPolicy = 'no-referrer';
        frame.height = '296';
        frame.width = '100%';
        frame.src = new URL('/mixtape/mixtape_device.html', origin).href;
        frame.onerror = unavailable;
        watchdog = setTimeout(unavailable, 10000);
        frame.onload = () => {
          if (my !== epoch) return;
          port?.close();
          const channel = new MessageChannel();
          port = channel.port1;
          port.onmessage = ({ data }) => {
            const event = deviceStatus(data);
            if (my === epoch && event) {
              clearTimeout(watchdog);
              report(event);
            }
          };
          frame.contentWindow.postMessage('between-us-player-v1', origin, [channel.port2]);
          port.postMessage({
            kind: 'mount',
            song: latest ? latest.song : publicSong(song),
          });
          if (latest) port.postMessage(latest);
        };
        host.replaceChildren(frame);
      } catch {
        unavailable();
      }
    },
    update(song, clock, now, force = false) {
      if (!active) return;
      latest = {
        kind: 'tick',
        song: publicSong(song),
        clock: publicClock(clock),
        now,
        sent: performance.timeOrigin + performance.now(),
        force,
      };
      port?.postMessage(latest);
    },
  };
}
