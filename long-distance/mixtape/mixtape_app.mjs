import { RoomClient } from './mixtape_client.mjs';
import { inviteFrom, inviteUrl, pastedInvite } from './mixtape_invites.mjs';
import { polling } from './mixtape_poll.mjs';
import { roomSocial } from './mixtape_social.mjs';
import { libraryPanel } from './mixtape_library_ui.mjs';
import { syncCheck } from './mixtape_sync_check.mjs';
import { roomClock } from './mixtape_clock.mjs';
import { readTime } from './mixtape_timeline.mjs';
import { el, notice } from '../shared/between_us_dom.mjs';
import { copyText, revealCopy } from '../shared/between_us_share.mjs';
import { listeningDeck, providerName } from './mixtape_deck.mjs';
import { parseTrack } from './mixtape_track.mjs';
import { download } from '../shared/between_us_files.mjs';
import { keepsake } from './mixtape_keepsake.mjs';

const $ = (id) => document.getElementById(id),
  client = new RoomClient(),
  say = (s, e = false) => notice($('status'), s, e);
// Only `invitation` may enter the fragment or clipboard. A seat is tab-local.
const clock = roomClock(),
  storageKey = 'mixtape.seat.v2';
let invitation = null,
  seat = null,
  snap = null,
  stop = () => {},
  generation = 0,
  reconnecting = false,
  survey = 0;
function stored() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    return null;
  }
}
function save() {
  try {
    if (seat) sessionStorage.setItem(storageKey, JSON.stringify({ invitation, seat }));
    else sessionStorage.removeItem(storageKey);
  } catch {
    /* In blocked storage the current document still works. */
  }
}
function validSeat(invite, ticket) {
  return (
    /^[A-Za-z0-9_-]{12}$/.test(invite?.id || '') &&
    [invite.key, ticket?.key].every(
      (k) => typeof k === 'string' && /^[A-Za-z0-9_-]{32}$/.test(k),
    ) &&
    invite.key !== ticket.key
  );
}
function validate(next) {
  if (
    !Number.isSafeInteger(next?.version) ||
    !Number.isSafeInteger(next.revision) ||
    !Number.isFinite(next.now) ||
    !next.self ||
    !Array.isArray(next.messages) ||
    !Array.isArray(next.people) ||
    !next.state?.timeline ||
    !Array.isArray(next.state.queue)
  )
    throw Error(
      'Incomplete room response. Restart the updated laptop server and reload this page.',
    );
}
function accept(next) {
  validate(next);
  if (
    snap &&
    (next.version < snap.version || (next.version === snap.version && next.now < snap.now))
  )
    return;
  const recalibrate =
    snap &&
    next.state.timeline.survey &&
    next.state.timeline.survey !== snap.state.timeline.survey;
  snap = next;
  social.render(snap);
  renderQueue();
  deck.render(snap.state);
  checks.show(snap);
  $('pinned').textContent = snap.state.dedication;
  if (recalibrate) {
    const active = seat;
    calibrate(2, true).catch((e) => {
      if (active === seat) connectionError(e);
    });
  }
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
  leave(
    'This seat is no longer available. The room may have ended or the host may have released your seat. Ask for a fresh invitation.',
  );
function connectionError(e) {
  if (!seat) return;
  if (e.status === 404 || e.status === 403) return roomEnded();
  reconnecting = true;
  say('Reconnecting to the room… ' + e.message, true);
}
function connected() {
  if (reconnecting) {
    reconnecting = false;
    say('Connected to your room again.');
  }
}
async function calibrate(count, fresh = false) {
  const active = seat,
    round = fresh ? ++survey : survey,
    observations = [];
  for (let i = 0; i < count && active && seat === active && round === survey; i++) {
    const sent = clock.local(),
      r = await client.session(active, 'clock');
    observations.push([sent, clock.local(), r.now]);
  }
  if (active !== seat || round !== survey) return;
  if (fresh) clock.forgetSamples();
  for (const sample of observations) clock.sample(...sample);
}
async function refresh() {
  const active = seat;
  if (!active || !snap) return;
  const next = await client.read(active);
  if (active === seat) {
    accept(next);
    connected();
  }
}
function enter(initial) {
  validate(initial);
  stop();
  generation++;
  const epoch = generation,
    abort = new AbortController();
  clock.reset(initial.now);
  snap = null;
  queueRevision = -1;
  $('lobby').hidden = $('waiting').hidden = true;
  $('room').hidden = false;
  accept(initial);
  say('Your listening room is ready.');
  const stopWatch = polling(
    async () => {
      if (epoch !== generation) return;
      const r = await client.session(seat, 'watch', { since: snap.version }, abort.signal);
      if (epoch === generation) {
        accept(r);
        connected();
      }
    },
    { delay: 80, failureDelay: 700, onError: connectionError },
  );
  calibrate(3).catch((e) => {
    if (epoch === generation) connectionError(e);
  });
  const timer = setInterval(() => {
    if (!document.hidden)
      calibrate(1).catch((e) => {
        if (epoch === generation) connectionError(e);
      });
  }, 15000);
  stop = () => {
    abort.abort();
    stopWatch();
    clearInterval(timer);
  };
}
async function task(button, fn) {
  const active = seat;
  button.disabled = true;
  try {
    return await fn();
  } catch (e) {
    if (seat === active) {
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
function hold(a, ticket) {
  if (!validSeat(a, ticket))
    throw Error(
      'The service did not return a private seat. Restart the updated laptop server and reload.',
    );
  invitation = a;
  seat = { id: a.id, key: ticket.key };
  address(a);
  save();
}
function waitAtDoor(name) {
  stop();
  const active = seat;
  generation++;
  $('lobby').hidden = true;
  $('waiting').hidden = false;
  $('room').hidden = true;
  $('waiting-note').textContent = name
    ? `Requested a seat as ${name}.`
    : 'Checking your saved seat…';
  say('');
  const check = async () => {
    if (active !== seat) return;
    const r = await client.session(active, 'admission');
    if (active !== seat) return;
    if (r.status === 'declined') return leave('The host declined this request.');
    if (r.status === 'admitted') {
      const initial = await client.read(active);
      if (active === seat) enter(initial);
    } else connected();
  };
  stop = polling(check, { delay: 1000, immediate: true, onError: connectionError });
}
async function openRoom(creating) {
  if ($('create').disabled || seat) return;
  $('create').disabled = $('join').disabled = true;
  try {
    if (creating) {
      say('Creating your listening room…');
      const {
        id,
        hostKey: key,
        inviteKey,
        ...initial
      } = await client.create($('host-name').value, +$('guest-limit').value);
      validate(initial);
      hold({ id, key: inviteKey }, { key });
      enter(initial);
    } else {
      const a = pastedInvite($('join-link').value.trim(), location.href),
        name = $('guest-name').value;
      say('Asking for a seat…');
      const ticket = await client.session(a, 'request', { name });
      hold(a, ticket);
      waitAtDoor(name);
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
roomForm('create-form', () => openRoom(true));
function prefillInvitation() {
  // Opening a different invitation in an existing lobby changes only the hash:
  // this module doesn't reload. Never silently switch an active room.
  if (seat) return;
  const incoming = inviteFrom(location.hash);
  $('lobby').prepend($(incoming ? 'guest-entry' : 'host-entry'));
  if (incoming) {
    $('join-link').value = inviteUrl(location.href, incoming);
    say('Someone saved you a seat. Enter your name and ask to join.');
  } else if (new URLSearchParams(location.hash.slice(1)).has('room')) {
    $('join-link').value = '';
    say(
      'This invitation is incomplete. Paste the full private link or create a new room.',
      true,
    );
  }
}
window.addEventListener('hashchange', prefillInvitation);
roomForm('join-form', () => openRoom(false));

$('copy-room').onclick = async () => {
  const active = seat,
    link = inviteUrl(location.href, invitation);
  const copied = await copyText(link);
  if (active !== seat) return;
  if (copied) say('Invitation copied. Send it to your person.');
  else {
    $('manual-invite').hidden = false;
    revealCopy($('room-link'), link);
    say('Copy the selected link.');
  }
};

async function command(op, fields = {}) {
  const epoch = generation;
  try {
    const next = await client.session(seat, op, fields);
    if (epoch !== generation) return null;
    accept(next);
    return next;
  } catch (e) {
    if (e.status === 409 && epoch === generation) await refresh();
    throw e;
  }
}
async function edit(action) {
  const active = seat;
  if (action.kind === 'align') {
    say('Measuring the room clock and cueing connected players…');
    await calibrate(3, true);
    if (active !== seat) return;
    await refresh();
    if (active !== seat) return;
  }
  const result = await command('edit', { action, revision: snap.revision });
  if (result && action.kind === 'align')
    say('Fresh cue sent. See Last sync check for each listener’s player reading.');
  return result;
}
let titleTimer,
  hintSeq = 0;
function songHint() {
  clearTimeout(titleTimer);
  const seq = ++hintSeq,
    value = $('song-url').value.trim(),
    active = seat;
  const hint = (s) => {
    $('song-hint').textContent = s;
  };
  if (!value || !active)
    return hint(
      'Paste a song link to preview its title. No player opens until you listen.',
    );
  let track;
  try {
    track = parseTrack(value);
  } catch (e) {
    return hint(e.message);
  }
  if ($('song-label').value.trim())
    return hint('Your custom title will be shared with the room.');
  hint(`${providerName(track)} link ready. Looking up its title…`);
  titleTimer = setTimeout(async () => {
    try {
      const r = await client.session(active, 'title', { url: track.url });
      if (active === seat && seq === hintSeq)
        hint(
          r.title
            ? `Song title: ${r.title}`
            : 'Title unavailable. You can still add this song or name it yourself.',
        );
    } catch {
      if (active === seat && seq === hintSeq)
        hint('Title lookup unavailable. Add will try again.');
    }
  }, 250);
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
          : `Added “${added.label}” to the room.`,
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

const deck = listeningDeck((button, action) => task(button, () => edit(action)), clock.now);
const checks = syncCheck({
  now: clock.now,
  measure: deck.measurement,
  send: (fields) => client.session(seat, 'sync-check', fields),
});
function tick() {
  if (!snap) return;
  $('heartbeat').textContent =
    snap.state.heartAt && clock.now() - snap.state.heartAt < 12000
      ? 'A little heart just crossed the miles ♥'
      : '';
  deck.tick();
}
setInterval(tick, 200);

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
const social = roomSocial(command, task, roomForm);
const library = libraryPanel({
  task,
  form: roomForm,
  call: async (fields) => {
    const active = seat;
    if (!active) return null;
    const r = await client.session(active, 'library', fields);
    return active === seat ? r : null;
  },
  commit: (draftId) => command('import', { revision: snap.revision, draftId }),
});
function leave(message) {
  reconnecting = false;
  stop();
  generation++;
  checks.reset();
  deck.reset();
  queueRevision = -1;
  snap = null;
  invitation = seat = null;
  save();
  social.reset();
  library.reset();
  $('waiting').hidden = true;
  address(null);
  $('lobby').prepend($('host-entry'));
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
for (const id of ['leave', 'cancel-request'])
  $(id).onclick = () =>
    task($(id), async () => {
      const active = seat;
      await client.session(active, 'leave');
      if (active === seat)
        leave('You left your seat. The music can keep playing for everyone else.');
    });
$('end-room').onclick = () => $('end-dialog').showModal();
$('keep-room').onclick = () => $('end-dialog').close();
$('confirm-end').onclick = () =>
  task($('confirm-end'), async () => {
    const active = seat;
    await client.close(active);
    if (active === seat) leave('Room closed for everyone.');
  });

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && snap) {
    const active = seat;
    Promise.all([refresh(), calibrate(2)]).catch((e) => {
      if (active === seat) connectionError(e);
    });
  }
});
$('heart').onclick = () => task($('heart'), () => edit({ kind: 'heart' }));
$('save-mix').onclick = () => {
  if (snap) download('our-mixtape.txt', keepsake(snap.state), 'text/plain;charset=utf-8');
};

prefillInvitation();
const saved = stored(),
  incoming = inviteFrom(location.hash);
if (
  saved?.seat?.id === saved?.invitation?.id &&
  validSeat(saved?.invitation, saved?.seat) &&
  ((!location.hash && !incoming) ||
    (incoming?.id === saved.invitation.id && incoming?.key === saved.invitation.key))
) {
  hold(saved.invitation, saved.seat);
  waitAtDoor();
}
