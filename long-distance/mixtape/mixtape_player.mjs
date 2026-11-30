import { providerApi } from './mixtape_provider_loader.mjs';
import { youtubePlayer } from './mixtape_youtube.mjs';
import { spotifyPlayer } from './mixtape_spotify.mjs';
import { corrections } from './mixtape_sync.mjs';
import { position } from './mixtape_timeline.mjs';
import { mediaDuration } from './mixtape_wire.mjs';

// This controller lives in the playback document. A tap in the parent followed
// by a fetch or MessagePort event is NOT a user gesture in a cross-origin player.
export function playerDock(host, report, load = providerApi) {
  let enabled = false,
    key = null,
    engine = null,
    epoch = 0,
    latest = null;
  let lastSync = -Infinity,
    lastPlaying = null,
    attempted = null,
    blocked = false,
    failed = false,
    lastStatus = '';
  function status(state, text) {
    const event = { key, state, text, duration: mediaDuration(engine?.duration()) };
    const signature = JSON.stringify(event);
    if (signature !== lastStatus) {
      lastStatus = signature;
      report(event);
    }
  }
  function clear() {
    epoch++;
    engine?.destroy();
    engine = key = latest = attempted = lastPlaying = null;
    blocked = failed = false;
    lastSync = -Infinity;
    lastStatus = '';
    host.replaceChildren();
  }
  function needsTap() {
    if (!latest?.clock.playing || failed) return;
    blocked = true;
    status(
      'blocked',
      'Tap Hear on this device in the player below. If needed, tap Play inside the music provider.',
    );
  }
  async function mount(song) {
    clear();
    if (!enabled || !song) {
      status('idle', 'Add or select a song to listen here.');
      return;
    }
    key = song.key;
    const token = epoch;
    status('loading', 'Connecting this device to the music provider…');
    try {
      const api = await load(song.provider);
      if (token !== epoch) return;
      const node = document.createElement('div');
      host.append(node);
      const adapter = await (song.provider === 'youtube' ? youtubePlayer : spotifyPlayer)(
        api,
        node,
        song.id,
        {
          onBlocked: () => {
            if (epoch === token) needsTap();
          },
          onError: (text) => {
            if (epoch === token) {
              failed = true;
              status('error', text);
            }
          },
        },
      );
      if (token !== epoch) {
        adapter.destroy();
        return;
      }
      engine = adapter;
      if (!failed) {
        status('ready', 'Player ready on this device.');
        sync(!!latest?.clock.playing);
      }
    } catch (e) {
      if (token === epoch) {
        failed = true;
        status('error', e.message);
      }
    }
  }
  function sync(force = false, tap = false) {
    if (!engine || !latest || failed) return;
    const at = performance.now(),
      { clock } = latest,
      wasPlaying = lastPlaying;
    if (!force && wasPlaying === clock.playing && at - lastSync < 700) return;
    lastSync = at;
    lastPlaying = clock.playing;
    const now = latest.now + (at - latest.received);
    try {
      const actual = { seconds: engine.seconds(), playing: engine.playing() };
      if (tap) {
        blocked = false;
        attempted = null;
        engine.unmute?.();
      }
      if (!clock.playing) {
        // Cancel even a play request that hasn't produced a playing event yet.
        if (wasPlaying && !actual.playing) engine.pause();
        attempted = null;
        blocked = false;
      } else if (actual.playing) {
        attempted = null;
        blocked = false;
      } else if (!tap) {
        if (
          engine.ended() &&
          mediaDuration(engine.duration()) &&
          position(clock, now) >= engine.duration() - 1
        ) {
          status('ended', 'Track finished here. Choose the next song or seek back.');
          return;
        }
        if (blocked) {
          needsTap();
          return;
        }
        if (engine.buffering()) {
          status('starting', 'Buffering on this device…');
          return;
        }
        if (attempted !== null) {
          // Spotify and some mobile browsers can decline play without an error event.
          if (at - attempted >= 3500) needsTap();
          return;
        }
      }
      if (clock.playing && !actual.playing) status('starting', 'Starting on this device…');
      for (const [op, arg] of corrections(clock, now, actual, { force })) {
        if (op === 'play') {
          attempted = at;
          const token = epoch;
          engine.play()?.catch?.(() => {
            if (epoch === token && attempted === at) needsTap();
          });
        } else if (op === 'seek') {
          // A live or preview-only track may not support seeking. Do not let that
          // swallow the play call made by a real tap on the silent device.
          try {
            engine.seek(arg)?.catch?.(() => {});
          } catch {}
        } else engine.pause();
      }
      if (!clock.playing) status('ready', 'Connected here. The room is paused.');
      else if (actual.playing) {
        const muted = engine.muted?.();
        status(
          muted ? 'muted' : 'playing',
          muted
            ? 'The local player is muted. Tap Hear on this device.'
            : 'Playing on this device. If silent, check media volume and Bluetooth output.',
        );
      }
    } catch {
      if (clock.playing) needsTap();
      else {
        failed = true;
        status(
          'error',
          'The local player did not respond. Retry it or use the provider link.',
        );
      }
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
      if ((song?.key || null) !== key) void mount(song);
      const prior = latest?.clock;
      const seek =
        prior &&
        prior.playing === clock.playing &&
        (prior.seconds !== clock.seconds || prior.stamp !== clock.stamp);
      latest = song ? { clock, now, received: performance.now() } : null;
      sync(force || seek);
    },
    // Called synchronously from the visible button INSIDE this iframe, never via
    // a parent command. It does not restart the room or the partner's audio.
    listenHere() {
      if (latest?.clock.playing) sync(true, true);
    },
  };
}
