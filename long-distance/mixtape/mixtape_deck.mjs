import { deviceClient } from './mixtape_device_client.mjs';
import { position, timecode } from './mixtape_timeline.mjs';

const $ = (id) => document.getElementById(id);
const phases = {
  off: 'Sound not connected',
  idle: 'Waiting for a song',
  loading: 'Connecting…',
  ready: 'Ready to listen',
  starting: 'Starting…',
  playing: 'Playing here',
  blocked: 'A tap is needed',
  muted: 'Player muted',
  ended: 'Track finished',
  error: 'Player unavailable',
};
export const providerName = (s) => (s.provider === 'youtube' ? 'YouTube' : 'Spotify');

export function listeningDeck(commit, now) {
  let room = null,
    song = null,
    enabled = false,
    local = null,
    measuredAt = -Infinity,
    dragging = null,
    working = false,
    session = 0;
  const device = deviceClient(
    $('embed'),
    (event) => {
      if (!enabled || event.key !== (song?.key || null)) return;
      local = event;
      measuredAt = performance.now();
      paint();
    },
    async () => {
      const r = await fetch('/api/player-host', {
        cache: 'no-store',
        signal: AbortSignal.timeout(7000),
      });
      if (!r.ok) throw new Error('Player host unavailable');
      return (await r.json()).origin || location.origin;
    },
  );
  function connect() {
    if (!song) return;
    enabled = true;
    local = null;
    paint();
    void device.enable(song);
    tick();
  }
  function disconnect() {
    enabled = false;
    local = dragging = null;
    device.disable();
    paint();
  }
  function time() {
    const duration = local?.duration,
      at = room ? position(room.timeline, now()) : 0;
    const value = dragging ? +$('scrub').value : at;
    $('position').textContent = timecode(duration ? Math.min(value, duration) : value);
    $('length').textContent = duration ? ' / ' + timecode(duration) : '';
    $('scrub-wrap').hidden = !duration;
    $('seek-form').hidden = !!duration;
    if (duration) {
      $('scrub').max = duration;
      if (!dragging) $('scrub').value = Math.min(at, duration);
      $('scrub').setAttribute(
        'aria-valuetext',
        timecode(+$('scrub').value) + ' of ' + timecode(duration),
      );
    }
  }
  function tick() {
    if (!room) return;
    time();
    device.update(song, room.timeline, now());
  }
  function paint() {
    const playing = !!room?.timeline.playing,
      index = room?.queue.indexOf(song) ?? -1;
    const phase = !enabled ? 'off' : local?.state || (song ? 'loading' : 'idle');
    $('deck').dataset.rolling = String(playing);
    $('room-state').textContent = !song
      ? 'Room idle'
      : playing
        ? 'Room playing'
        : 'Room paused';
    $('current-title').textContent = song?.label || 'No song selected';
    $('track-info').textContent = song
      ? `${providerName(song)} · Track ${index + 1} of ${room.queue.length}${song.titleUnavailable ? ' · Title unavailable' : ''}`
      : 'Add your first song below.';
    $('name-form').hidden = !song?.titleUnavailable;
    $('open-song').hidden = !song;
    if (song) {
      $('open-song').href = song.url;
      $('open-song').textContent = 'Open on ' + providerName(song) + ' ↗';
    } else $('open-song').removeAttribute('href');
    $('previous').disabled = working || index < 1;
    $('next').disabled = working || index < 0 || index >= room.queue.length - 1;
    $('play').hidden = playing;
    $('play').disabled = working || !song || playing;
    $('play').textContent = enabled ? 'Play together' : 'Play & listen here';
    $('pause').hidden = !playing;
    $('pause').disabled = working || !playing;
    $('scrub').disabled = working || !song;
    $('player-tools').dataset.phase = phase;
    $('local-state').textContent = phases[phase];
    const hint =
      local?.text ||
      (enabled
        ? 'Preparing the player on this device…'
        : playing
          ? 'The room is playing. Tap Listen here to join the song on this phone.'
          : 'Choose Listen here to connect sound on this phone.');
    if ($('player-msg').textContent !== hint) $('player-msg').textContent = hint;
    $('enable-player').hidden = enabled && phase !== 'error';
    $('enable-player').textContent =
      phase === 'error' ? 'Retry this player' : 'Listen here';
    $('enable-player').disabled = !song;
    $('disable-player').hidden = !enabled;
    $('resync').disabled = working;
    $('drift').textContent = !enabled
      ? ''
      : local?.driftMs == null
        ? 'Waiting for a settled player position…'
        : `Player vs room: ${Math.abs(local.driftMs)} ms ${local.driftMs < 0 ? 'behind' : 'ahead'} (this device’s estimate).`;
    $('resync').hidden = !enabled || !['ready', 'playing', 'ended'].includes(phase);
    time();
  }
  async function send(button, action) {
    if (working || !song) return;
    const gen = session;
    working = true;
    paint();
    try {
      await commit(button, action);
    } finally {
      if (gen === session) {
        working = false;
        paint();
      }
    }
  }
  $('enable-player').onclick = connect;
  $('disable-player').onclick = disconnect;
  $('resync').onclick = () => send($('resync'), { kind: 'align' });
  $('play').onclick = () => {
    if (!enabled) connect(); // Explicit local Play & listen. A remote edit never loads a player.
    void send($('play'), { kind: 'play' });
  };
  $('pause').onclick = () => send($('pause'), { kind: 'pause' });
  for (const [id, by] of [
    ['previous', -1],
    ['next', 1],
  ])
    $(id).onclick = () => send($(id), { kind: 'skip', by });
  $('scrub').oninput = () => {
    dragging = song?.key;
    time();
  };
  $('scrub').onchange = () => {
    const key = dragging,
      seconds = +$('scrub').value;
    dragging = null;
    if (key && key === song?.key) void send($('scrub'), { kind: 'seek', seconds });
  };
  $('scrub').onpointercancel = () => {
    dragging = null;
    time();
  };
  return {
    measurement(since) {
      if (!enabled) return { phase: 'off' };
      if (
        local &&
        measuredAt >= since &&
        ['ready', 'playing'].includes(local.state) &&
        local.driftMs != null
      )
        return { phase: local.state, driftMs: local.driftMs };
      return {
        phase:
          local && ['blocked', 'muted', 'error', 'ended'].includes(local.state)
            ? local.state
            : 'unknown',
      };
    },
    render(state) {
      const next = state.queue.find((s) => s.key === state.current);
      if (next?.key !== song?.key) {
        local = dragging = null;
        $('new-title').value = '';
      }
      room = state;
      song = next;
      paint();
      tick();
    },
    tick,
    reset() {
      session++;
      working = false;
      room = song = null;
      disconnect();
    },
  };
}
