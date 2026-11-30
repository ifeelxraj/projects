import { providerApi } from './mixtape_provider_loader.mjs';
import { youtubePlayer } from './mixtape_youtube.mjs';
import { spotifyPlayer } from './mixtape_spotify.mjs';
import { corrections } from './mixtape_sync.mjs';

export function playerDock(host, report, load = providerApi) {
  let enabled = false,
    key = null,
    engine = null,
    epoch = 0,
    last = 0;
  function clear() {
    epoch++;
    engine?.destroy();
    engine = null;
    key = null;
    host.replaceChildren();
  }
  async function mount(song) {
    clear();
    if (!enabled || !song) return;
    key = song.key;
    const token = epoch;
    try {
      const api = await load(song.provider);
      if (token !== epoch) return;
      const node = document.createElement('div');
      host.append(node);
      const adapter = await (song.provider === 'youtube' ? youtubePlayer : spotifyPlayer)(
        api,
        node,
        song.id,
        (text, error) => {
          if (token === epoch) report(text, error);
        },
      );
      if (token !== epoch) {
        adapter.destroy();
        return;
      }
      engine = adapter;
      last = 0;
      report('Player ready. Use the room controls on either device.');
    } catch (e) {
      if (token === epoch) report(e.message, true);
    }
  }
  return {
    enable(song) {
      enabled = true;
      return mount(song);
    },
    disable() {
      enabled = false;
      clear();
    },
    update(song, clock, now, force = false) {
      if (!enabled) return;
      if ((song?.key || null) !== key) {
        void mount(song);
        return;
      }
      if (!engine || (!force && Date.now() - last < 1200)) return;
      last = Date.now();
      try {
        for (const [op, arg] of corrections(
          clock,
          now,
          { seconds: engine.seconds(), playing: engine.playing() },
          { force },
        ))
          engine[op](arg);
      } catch {
        report('Use the provider player or try syncing again.', true);
      }
    },
  };
}
