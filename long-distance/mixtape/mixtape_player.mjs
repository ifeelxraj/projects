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
    lastStatus = '',
    cueTimer,
    cueStamp,
    seekAt = -Infinity,
    cooldown = 1200;
  function status(state, text, driftMs = null) {
    const event = {
      key,
      state,
      text,
      driftMs,
      duration: mediaDuration(engine?.duration()),
    };
    const signature = JSON.stringify(event);
    if (signature !== lastStatus) {
      lastStatus = signature;
      report(event);
    }
  }
  function clear() {
    epoch++;
    clearTimeout(cueTimer);
    cueStamp = null;
    seekAt = -Infinity;
    cooldown = 1200;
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
    const now = latest.now + (at - latest.received);
    // A future cue travels over ordinary long polling (also works through Quick Tunnels).
    // Pause/seek once to pre-cue, then wake at the shared deadline rather than the next poll.
    if (clock.playing && now < clock.stamp && !tap) {
      if (cueStamp !== clock.stamp || force) {
        clearTimeout(cueTimer);
        cueStamp = clock.stamp;
        attempted = null;
        lastPlaying = null;
        try {
          if (engine.playing()) engine.pause();
          engine.seek(clock.seconds)?.catch?.(() => {});
        } catch {}
        cueTimer = setTimeout(
          () => {
            cueStamp = null;
            sync();
          },
          Math.max(1, Math.ceil(clock.stamp - now)),
        );
        status('starting', 'Cued for the shared start…');
      }
      return;
    }
    clearTimeout(cueTimer);
    cueStamp = null;
    if (!force && wasPlaying === clock.playing && at - lastSync < 160) return;
    lastSync = at;
    lastPlaying = clock.playing;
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
      const diff = actual.seconds - position(clock, now),
        fresh = engine.fresh?.() !== false;
      const commands = corrections(clock, now, actual, {
        force,
        canSeek: fresh && at - seekAt >= cooldown,
      });
      if (Math.abs(diff) < 0.2) cooldown = 1200;
      for (const [op, arg] of commands) {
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
            // Let the provider settle before remeasuring; back off on ignored seeks.
            if (!force && at - seekAt < cooldown + 1500)
              cooldown = Math.min(8000, cooldown * 2);
            seekAt = at;
            engine.seek(arg)?.catch?.(() => {});
          } catch {}
        } else engine.pause();
      }
      const drift =
        fresh &&
        at - seekAt >= 300 &&
        clock.playing === actual.playing &&
        !engine.buffering()
          ? Math.round(diff * 100) * 10
          : null;
      if (!clock.playing) status('ready', 'Connected here. The room is paused.', drift);
      else if (actual.playing) {
        const muted = engine.muted?.();
        status(
          muted ? 'muted' : 'playing',
          muted
            ? 'The local player is muted. Tap Hear on this device.'
            : 'Playing on this device. If silent, check media volume and Bluetooth output.',
          muted ? null : drift,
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
