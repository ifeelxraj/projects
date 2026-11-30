import { RoomClient } from './mixtape_client.mjs';
import { inviteFrom, inviteUrl, pastedInvite } from './mixtape_invites.mjs';
import { polling } from './mixtape_poll.mjs';
import { clockOffset, position, timecode, readTime } from './mixtape_timeline.mjs';
import { el, notice } from '../shared/between_us_dom.mjs';
import { copyText, revealCopy } from '../shared/between_us_share.mjs';
import { deviceClient } from './mixtape_device_client.mjs';
import { download } from '../shared/between_us_files.mjs';
import { keepsake } from './mixtape_keepsake.mjs';

const $ = (id) => document.getElementById(id),
  client = new RoomClient(),
  say = (s, e = false) => notice($('status'), s, e);
let invite = null,
  snap = null,
  offset = 0,
  stop = () => {},
  generation = 0,
  reconnecting = false;
function render() {
  if (!snap) return;
  $('presence').textContent =
    (snap.listeners > 1 ? 'Your person is here too.' : 'Your seat is ready.') +
    ' · ' +
    snap.state.queue.length +
    ' songs';
  renderQueue();
  renderTransport();
  $('pinned').textContent = snap.state.dedication;
}
function accept(next, sent) {
  if (
    snap &&
    (next.revision < snap.revision ||
      (next.revision === snap.revision && next.now < snap.now))
  )
    return;
  offset = clockOffset(sent, Date.now(), next.now);
  snap = next;
  render();
}
async function refresh() {
  if (document.hidden || !invite) return;
  const id = generation,
    sent = Date.now(),
    next = await client.read(invite);
  if (id === generation) {
    accept(next, sent);
    if (reconnecting) {
      reconnecting = false;
      say('Connected to your room again.');
    }
  }
}
async function enter(a) {
  const sent = Date.now(),
    next = await client.read(a);
  stop();
  generation++;
  snap = null;
  invite = a;
  history.replaceState(null, '', inviteUrl(location.href, a));
  $('lobby').hidden = true;
  $('room').hidden = false;
  accept(next, sent);
  stop = polling(refresh, {
    onError: (e) => {
      if (e.status === 404)
        leave('This room ended or expired. Make a fresh one to reconnect.');
      else {
        reconnecting = true;
        say('Reconnecting to the room… ' + e.message, true);
      }
    },
  });
  say('Your listening room is ready.');
}
async function task(button, fn) {
  button.disabled = true;
  try {
    await fn();
  } catch (e) {
    say(e.message, true);
  } finally {
    button.disabled = false;
    if (snap && (button.id === 'play' || button.id === 'pause')) renderTransport();
  }
}
$('create').onclick = () =>
  task($('create'), async () => {
    const { id, key } = await client.create();
    await enter({ id, key });
  });

const incoming = inviteFrom(location.hash);
if (incoming) {
  $('join-link').value = inviteUrl(location.href, incoming);
  say('Someone saved you a seat. Choose Join their room.');
}
$('join-form').onsubmit = (e) => {
  e.preventDefault();
  task(e.submitter, () => enter(pastedInvite($('join-link').value.trim(), location.href)));
};

$('copy-room').onclick = async () => {
  const link = inviteUrl(location.href, invite);
  if (await copyText(link)) say('Invitation copied. Send it to your person.');
  else {
    $('manual-invite').hidden = false;
    revealCopy($('room-link'), link);
    say('Copy the selected link.');
  }
};

async function edit(action) {
  const epoch = generation,
    sent = Date.now();
  try {
    const next = await client.edit(invite, snap.revision, action);
    if (epoch === generation) accept(next, sent);
  } catch (e) {
    if (e.status === 409) await refresh();
    throw e;
  }
}
$('song-form').onsubmit = (e) => {
  e.preventDefault();
  task(e.submitter, async () => {
    await edit({ kind: 'add', url: $('song-url').value, label: $('song-label').value });
    e.target.reset();
    say('Song added for both of you.');
  });
};

function control(text, action, disabled = false) {
  const b = el('button', { type: 'button', class: 'subtle', disabled }, text);
  b.onclick = () => task(b, () => edit(action));
  return b;
}
let queueRevision = -1;
function renderQueue() {
  if (queueRevision === snap.revision) return;
  queueRevision = snap.revision;
  const list = $('queue');
  list.replaceChildren();
  if (!snap.state.queue.length) {
    list.append(
      el('p', { class: 'empty' }, 'Your mixtape is a blank cassette. Add the first song.'),
    );
    return;
  }
  for (const [i, s] of snap.state.queue.entries()) {
    const active = s.key === snap.state.current;
    list.append(
      el(
        'div',
        { class: 'list-row' },
        el('strong', {}, `${i + 1}. ${s.label}`),
        el('p', { class: 'small' }, (active ? 'Now selected · ' : '') + s.provider),
        el(
          'div',
          { class: 'row' },
          control('Select', { kind: 'select', key: s.key }, active),
          control('Earlier ↑', { kind: 'move', key: s.key, by: -1 }, i === 0),
          control(
            'Later ↓',
            { kind: 'move', key: s.key, by: 1 },
            i === snap.state.queue.length - 1,
          ),
          control('Remove', { kind: 'remove', key: s.key }),
        ),
      ),
    );
  }
}

const dock = deviceClient(
  $('embed'),
  (s, e = false) => notice($('player-msg'), s, e),
  async () => {
    const r = await fetch('/api/player-host', { cache: 'no-store' });
    if (!r.ok) throw new Error('Player host unavailable');
    return (await r.json()).origin || location.origin;
  },
);
$('enable-player').onclick = () => {
  if (!current()) {
    say('Add a song first.');
    return;
  }
  dock.enable(current());
  $('enable-player').hidden = true;
  $('disable-player').hidden = false;
  $('resync').hidden = false;
};
$('disable-player').onclick = () => {
  dock.disable();
  $('enable-player').hidden = false;
  $('disable-player').hidden = true;
  $('resync').hidden = true;
  $('player-msg').textContent = 'Player disconnected.';
};
function current() {
  return snap?.state.queue.find((s) => s.key === snap.state.current);
}
function renderTransport() {
  const song = current();
  $('current-title').textContent = song?.label || 'No song selected';
  $('open-song').hidden = !song;
  if (song) {
    $('open-song').href = song.url;
    $('open-song').textContent =
      'Open on ' + (song.provider === 'spotify' ? 'Spotify' : 'YouTube') + ' ↗';
  }
  $('play').disabled = !song || snap.state.timeline.playing;
  $('pause').disabled = !song || !snap.state.timeline.playing;
  tick();
}
function tick() {
  if (!snap) return;
  const now = Date.now() + offset;
  $('heartbeat').textContent =
    snap.state.heartAt && now - snap.state.heartAt < 12000
      ? 'A little heart just crossed the miles ♥'
      : '';
  $('position').textContent = timecode(position(snap.state.timeline, now));
  dock.update(current(), snap.state.timeline, now);
}
for (const kind of ['play', 'pause'])
  $(kind).onclick = () =>
    task($(kind), async () => {
      await edit({ kind });
      renderTransport();
    });
setInterval(tick, 500);

$('seek-form').onsubmit = (e) => {
  e.preventDefault();
  task(e.submitter, () =>
    edit({ kind: 'seek', seconds: readTime($('seek').value.trim()) }),
  );
};

$('dedicate-form').onsubmit = (e) => {
  e.preventDefault();
  task(e.submitter, () => edit({ kind: 'dedicate', text: $('dedicate').value }));
};
$('resync').onclick = () => {
  if (snap) dock.update(current(), snap.state.timeline, Date.now() + offset, true);
};
function leave(message) {
  reconnecting = false;
  stop();
  generation++;
  dock.disable();
  queueRevision = -1;
  snap = null;
  invite = null;
  history.replaceState(null, '', location.pathname);
  $('room').hidden = true;
  $('lobby').hidden = false;
  $('queue').replaceChildren();
  $('pinned').textContent = '';
  $('room-link').value = '';
  $('join-link').value = '';
  $('dedicate').value = '';
  $('manual-invite').hidden = true;
  $('enable-player').hidden = false;
  $('disable-player').hidden = true;
  $('resync').hidden = true;
  say(message);
}
$('leave').onclick = () => leave('You left this device. Your partner can keep the room.');
$('end-room').onclick = () => $('end-dialog').showModal();
$('keep-room').onclick = () => $('end-dialog').close();
$('confirm-end').onclick = () =>
  task($('confirm-end'), async () => {
    await client.close(invite);
    $('end-dialog').close();
    leave('Room closed for both of you.');
  });

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && invite) refresh().catch((e) => say(e.message, true));
});
$('heart').onclick = () => task($('heart'), () => edit({ kind: 'heart' }));
$('save-mix').onclick = () => {
  if (snap) download('our-mixtape.txt', keepsake(snap.state), 'text/plain;charset=utf-8');
};
