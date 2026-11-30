import { RoomClient } from './mixtape_client.mjs';
import { inviteFrom, inviteUrl, pastedInvite } from './mixtape_invites.mjs';
import { polling } from './mixtape_poll.mjs';
import { clockOffset, readTime } from './mixtape_timeline.mjs';
import { el, notice } from '../shared/between_us_dom.mjs';
import { copyText, revealCopy } from '../shared/between_us_share.mjs';
import { listeningDeck, providerName } from './mixtape_deck.mjs';
import { parseTrack } from './mixtape_track.mjs';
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
  deck.render(snap.state);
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
function address(a) {
  // A sandboxed embed can deny history changes. The live room and Copy invitation
  // must still work. Change only our fragment, not a preview host's path or query.
  const url = new URL(location.href);
  url.hash = a ? new URL(inviteUrl(url, a)).hash : '';
  try {
    history.replaceState(null, '', url);
  } catch (e) {
    if (e.name !== 'SecurityError') throw e;
  }
}
const roomEnded = () =>
  leave('This room has ended or expired. Create a new one or ask for a fresh invitation.');
function connectionError(e) {
  if (!invite) return;
  if (e.status === 404) return roomEnded();
  reconnecting = true;
  say('Reconnecting to the room… ' + e.message, true);
}
async function refresh() {
  if (document.hidden || !invite) return;
  const id = generation,
    sent = Date.now();
  try {
    const next = await client.read(invite);
    if (id !== generation) return;
    accept(next, sent);
    if (reconnecting) {
      reconnecting = false;
      say('Connected to your room again.');
    }
  } catch (e) {
    // Ignore errors from a poll that finished after leaving or switching rooms.
    if (id === generation) throw e;
  }
}
function enter(a, initial, sent) {
  if (
    !a.key ||
    !a.id ||
    !Number.isSafeInteger(initial?.revision) ||
    !Number.isFinite(initial.now) ||
    !Array.isArray(initial.state?.queue) ||
    !initial.state.timeline
  )
    throw new Error(
      'The room service returned an incomplete room. Reload the live preview and try again.',
    );
  address(a);
  stop();
  generation++;
  snap = null;
  reconnecting = false;
  queueRevision = -1;
  invite = a;
  $('lobby').hidden = true;
  $('room').hidden = false;
  accept(initial, sent);
  stop = polling(refresh, { onError: connectionError });
  say('Your listening room is ready.');
}
async function task(button, fn) {
  const active = invite;
  button.disabled = true;
  try {
    await fn();
  } catch (e) {
    if (active === invite) {
      if (active && e.status === 404) roomEnded();
      else say(e.message, true);
    }
  } finally {
    button.disabled = false;
  }
}
// These forms issue JSON commands, not navigation. Some preview frames suppress
// native form submission before a submit event is dispatched. Intercept the
// default button activation (including Enter) and keep HTML constraint validation.
function roomForm(id, run) {
  const form = $(id),
    button = form.querySelector('button');
  function activate(e) {
    e.preventDefault();
    if (!button.disabled && form.reportValidity()) run(button, form);
  }
  button.addEventListener('click', activate);
  form.addEventListener('submit', activate);
}
async function openRoom(mode) {
  const creating = mode === 'create';
  if ($('create').disabled || invite) return;
  $('create').disabled = $('join').disabled = true;
  const sent = Date.now();
  try {
    if (creating) {
      say('Creating your listening room…');
      const { id, key, ...initial } = await client.create();
      enter({ id, key }, initial, sent);
    } else {
      const a = pastedInvite($('join-link').value.trim(), location.href);
      say('Opening the invitation…');
      enter(a, await client.read(a), sent);
    }
  } catch (e) {
    if (!creating && e.status === 404)
      say(
        'That invitation no longer opens a room. Ask for a fresh link or create your own room.',
        true,
      );
    else say(e.message, true);
  } finally {
    $('create').disabled = $('join').disabled = false;
  }
}
$('create').onclick = () => openRoom('create');
function prefillInvitation() {
  // Opening a different invitation in an existing lobby changes only the hash:
  // this module doesn't reload. Never silently switch an active room.
  if (invite) return;
  const incoming = inviteFrom(location.hash);
  if (incoming) {
    $('join-link').value = inviteUrl(location.href, incoming);
    say('Someone saved you a seat. Choose Join their room.');
  } else if (new URLSearchParams(location.hash.slice(1)).has('room')) {
    $('join-link').value = '';
    say(
      'This invitation is incomplete. Paste the full private link or create a new room.',
      true,
    );
  }
}
window.addEventListener('hashchange', prefillInvitation);
prefillInvitation();
roomForm('join-form', () => openRoom('join'));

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
    if (epoch !== generation) return false;
    accept(next, sent);
    return next;
  } catch (e) {
    if (e.status === 409 && epoch === generation) await refresh();
    throw e;
  }
}
function songHint() {
  const value = $('song-url').value.trim();
  let text = 'Add a link to look up its title. No player opens until you listen.';
  if (value) {
    try {
      const provider = providerName(parseTrack(value));
      text = $('song-label').value.trim()
        ? 'Your custom title will be shared with both listeners.'
        : `${provider} link ready. Add it to fetch the song title.`;
    } catch (e) {
      text = e.message;
    }
  }
  $('song-hint').textContent = text;
}
$('song-url').oninput = $('song-label').oninput = songHint;
roomForm('song-form', (button, form) =>
  task(button, async () => {
    const url = $('song-url').value,
      label = $('song-label').value,
      my = generation;
    button.textContent = label.trim() ? 'Adding song…' : 'Finding song title…';
    $('song-hint').textContent = label.trim()
      ? 'Saving your title…'
      : 'Asking the provider for the song name…';
    form.setAttribute('aria-busy', 'true');
    try {
      const updated = await edit({ kind: 'add', url, label });
      if (!updated) return;
      if ($('song-url').value === url && $('song-label').value === label) form.reset();
      const added = updated.state.queue.at(-1);
      say(
        added.titleUnavailable
          ? 'Song added. The provider didn’t return a title.'
          : `Added “${added.label}” for both of you.`,
      );
    } finally {
      button.textContent = 'Add to our mixtape';
      form.removeAttribute('aria-busy');
      if (my === generation) songHint();
    }
  }),
);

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
    const title = control(`${i + 1}. ${s.label}`, { kind: 'select', key: s.key }, active);
    title.className = 'queue-title';
    list.append(
      el(
        'div',
        { class: 'list-row', 'aria-current': active ? 'true' : null },
        title,
        el(
          'p',
          { class: 'small' },
          (active ? 'On the turntable · ' : '') + providerName(s),
        ),
        el(
          'div',
          { class: 'row' },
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

const deck = listeningDeck(
  (button, action) => task(button, () => edit(action)),
  () => Date.now() + offset,
);
function tick() {
  if (!snap) return;
  $('heartbeat').textContent =
    snap.state.heartAt && Date.now() + offset - snap.state.heartAt < 12000
      ? 'A little heart just crossed the miles ♥'
      : '';
  deck.tick();
}
setInterval(tick, 500);

roomForm('name-form', (button) =>
  task(button, () =>
    edit({ kind: 'rename', key: snap.state.current, label: $('new-title').value }),
  ),
);

roomForm('seek-form', (button) =>
  task(button, () => edit({ kind: 'seek', seconds: readTime($('seek').value.trim()) })),
);

roomForm('dedicate-form', (button) =>
  task(button, () => edit({ kind: 'dedicate', text: $('dedicate').value })),
);
function leave(message) {
  reconnecting = false;
  stop();
  generation++;
  deck.reset();
  queueRevision = -1;
  snap = null;
  invite = null;
  address(null);
  if ($('end-dialog').open) $('end-dialog').close();
  $('room').hidden = true;
  $('lobby').hidden = false;
  $('queue').replaceChildren();
  $('pinned').textContent = '';
  $('room-link').value = '';
  $('join-link').value = '';
  $('dedicate').value = '';
  $('manual-invite').hidden = true;
  $('name-form').reset();
  $('song-form').reset();
  songHint();
  $('heartbeat').textContent = '';
  say(message);
}
$('leave').onclick = () => leave('You left this device. Your partner can keep the room.');
$('end-room').onclick = () => $('end-dialog').showModal();
$('keep-room').onclick = () => $('end-dialog').close();
$('confirm-end').onclick = () =>
  task($('confirm-end'), async () => {
    const active = invite;
    await client.close(active);
    if (active === invite) leave('Room closed for both of you.');
  });

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && invite) refresh().catch(connectionError);
});
$('heart').onclick = () => task($('heart'), () => edit({ kind: 'heart' }));
$('save-mix').onclick = () => {
  if (snap) download('our-mixtape.txt', keepsake(snap.state), 'text/plain;charset=utf-8');
};
