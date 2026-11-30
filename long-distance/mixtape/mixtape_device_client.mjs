import { publicSong, publicClock } from './mixtape_wire.mjs';

export function deviceClient(host, report, getOrigin = async () => location.origin) {
  let frame,
    port,
    epoch = 0,
    latest = null;
  function disable() {
    epoch++;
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
      const my = epoch;
      try {
        const origin = await getOrigin();
        if (epoch !== my) return;
        frame = document.createElement('iframe');
        frame.title = 'Consented music player';
        frame.allow = 'autoplay; encrypted-media; fullscreen';
        frame.referrerPolicy = 'no-referrer';
        frame.height = '230';
        frame.width = '100%';
        frame.src = new URL('/mixtape/mixtape_device.html', origin).href;
        frame.onload = () => {
          if (my !== epoch) return;
          port?.close();
          const channel = new MessageChannel();
          port = channel.port1;
          port.onmessage = ({ data }) => {
            if (my === epoch && typeof data?.text === 'string')
              report(data.text.slice(0, 240), data.error === true);
          };
          frame.contentWindow.postMessage('between-us-player-v1', origin, [channel.port2]);
          port.postMessage({ kind: 'mount', song: publicSong(song) });
          if (latest) port.postMessage(latest);
        };
        host.replaceChildren(frame);
      } catch {
        if (my === epoch) report('Player host unavailable. Use the provider link.', true);
      }
    },
    update(song, clock, now, force = false) {
      if (!frame) return;
      latest = {
        kind: 'tick',
        song: publicSong(song),
        clock: publicClock(clock),
        now,
        force,
      };
      port?.postMessage(latest);
    },
  };
}
