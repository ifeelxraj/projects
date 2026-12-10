import { mountBackupView } from './jarvis-backup-view.mjs';
import { COMMANDS, respond } from './jarvis-engine.mjs';
import { clockText, freshState, idText, readState, STORAGE_KEY } from './jarvis-state.mjs';

const $ = (id) => document.getElementById(id);
const node = (tag, cls = '', text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
const btn = (text, cls, handler) => {
  const b = node('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', handler);
  return b;
};
const names = {
  console: 'Command center',
  tasks: 'Task queue',
  memory: 'Memory',
  focus: 'Focus timer',
  library: 'Command library',
  settings: 'Preferences',
};
let state = freshState(),
  canSave = true,
  modelEnabled = false,
  busy = false,
  preset = 25,
  speechOn = false;
let toastTimeout = 0,
  voiceRecognition = null;
function warnStorage(text) {
  $('storage-alert').hidden = false;
  $('storage-alert').textContent = text;
}
try {
  state = readState(localStorage.getItem(STORAGE_KEY));
} catch {
  canSave = false;
  warnStorage(
    'Session-only mode: storage is unavailable or unreadable. Existing saved data will not be overwritten.',
  );
}
const backup = mountBackupView({
  getDesk: () => state,
  canSave: () => canSave,
  // A confirmed replacement is already persisted; never route it through the session-only fallback.
  setDesk(next) {
    state = next;
    render();
  },
});
function save(next) {
  if (next === state) return;
  backup.changed();
  state = next;
  if (!canSave) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    canSave = false;
    warnStorage('Storage is full or blocked. New changes are session-only; export them in Preferences.');
  }
}
window.addEventListener('storage', (e) => {
  if (!canSave || (e.key !== STORAGE_KEY && e.key !== null)) return;
  backup.changed();
  try {
    state = readState(localStorage.getItem(STORAGE_KEY));
    render();
  } catch {
    canSave = false;
    warnStorage('Another tab wrote unreadable data. Saving is paused to preserve it.');
  }
});
function toast(text) {
  clearTimeout(toastTimeout);
  $('toast').textContent = text;
  $('toast').hidden = false;
  toastTimeout = setTimeout(() => {
    $('toast').hidden = true;
  }, 3500);
}
function menu(open) {
  $('sidebar').classList.toggle('open', open);
  $('scrim').hidden = !open;
  $('open-nav').setAttribute('aria-expanded', String(open));
  if (open) $('close-nav').focus();
}
function showPage(page, push = true) {
  if (!Object.hasOwn(names, page)) page = 'console';
  if (page !== 'settings') backup.leave();
  for (const [key] of Object.entries(names)) $(`page-${key}`).hidden = key !== page;
  for (const b of document.querySelectorAll('.nav')) {
    b.classList.toggle('active', b.dataset.page === page);
    if (b.dataset.page === page) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  if (push && location.hash !== '#' + page) history.pushState(null, '', '#' + page);
  $('crumb').textContent = names[page];
  document.title = `${names[page]} · JARVIS`;
  menu(false);
  render();
  window.scrollTo(0, 0);
  if (push) $('main').focus({ preventScroll: true });
}
$('open-nav').onclick = () => menu(true);
$('close-nav').onclick = $('scrim').onclick = () => {
  menu(false);
  $('open-nav').focus();
};
for (const b of document.querySelectorAll('[data-page]')) b.onclick = () => showPage(b.dataset.page);
window.addEventListener('popstate', () => showPage(location.hash.slice(1), false));
window.matchMedia('(min-width:866px)').addEventListener('change', (e) => {
  if (e.matches) menu(false);
});

function message(author, text, options = {}) {
  const log = $('chat-log'),
    row = node('div', `message ${author}${options.error ? ' error' : ''}`);
  const avatar = node('span', 'message-avatar');
  avatar.setAttribute('aria-hidden', 'true');
  if (author === 'user') avatar.textContent = 'OP';
  else {
    const img = node('img');
    img.src = './jarvis-mark.svg';
    img.alt = '';
    avatar.append(img);
  }
  const body = node('div', 'message-body'),
    meta = node(
      'div',
      'message-meta',
      author === 'user' ? 'You' : options.model ? 'Jarvis · local model' : 'Jarvis',
    );
  const stamp = node('time', '', clockText(Date.now()));
  stamp.dateTime = new Date().toISOString();
  meta.append(stamp);
  body.append(meta, node('p', '', text));
  row.append(avatar, body);
  log.append(row);
  while (log.children.length > 64) log.firstElementChild.remove();
  log.scrollTop = log.scrollHeight;
  return body;
}
function localVoice() {
  return (
    window.speechSynthesis
      ?.getVoices()
      .find((v) => v.localService && v.lang.toLowerCase().startsWith('en')) ||
    window.speechSynthesis?.getVoices().find((v) => v.localService)
  );
}
function say(text) {
  const voice = speechOn && localVoice();
  if (!voice) return;
  const u = new SpeechSynthesisUtterance(text.slice(0, 800));
  u.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
function voiceOptions() {
  const v = localVoice();
  $('speak').disabled = !v;
  $('voice-state').textContent = v
    ? `On-device voice available: ${v.name}.`
    : 'No installed on-device voice is available in this browser.';
  if (!v) {
    speechOn = false;
    $('speak').checked = false;
  }
}
$('speak').onchange = (e) => {
  speechOn = Boolean(e.target.checked && localVoice());
  if (!speechOn) window.speechSynthesis?.cancel();
};
window.speechSynthesis?.addEventListener('voiceschanged', voiceOptions);
function compose(text) {
  showPage('console');
  $('prompt').value = text;
  $('prompt').focus();
  $('prompt').setSelectionRange(text.length, text.length);
}
async function send(command, { stream = true } = {}) {
  if (busy) {
    toast('Wait for the current answer.');
    return null;
  }
  if (stream) message('user', command);
  const r = respond(command, state);
  save(r.state);
  render();
  let answer = r.text,
    isError = r.kind === 'error',
    isModel = false;
  if (r.kind === 'ask' && modelEnabled) {
    busy = true;
    $('composer').setAttribute('aria-busy', 'true');
    $('composer').querySelector('.send').disabled = true;
    try {
      const res = await fetch('./api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: r.question }),
        signal: AbortSignal.timeout(50000),
      });
      const data = await res.json();
      if (!res.ok || typeof data.answer !== 'string')
        throw new Error(data.error || 'No model answer was available.');
      answer = data.answer;
      isModel = true;
    } catch (e) {
      answer = e.name === 'TimeoutError' ? 'The local model timed out.' : e.message;
      isError = true;
    } finally {
      busy = false;
      $('composer').removeAttribute('aria-busy');
      $('composer').querySelector('.send').disabled = false;
    }
  } else if (r.kind === 'ask') {
    answer =
      'Open-ended chat is off on this desk. Enable a local model on your own machine (see Preferences). Tasks, notes, calculations and focus plans work now.';
  }
  if (stream) {
    message('assistant', answer, { error: isError, model: isModel });
    say(answer);
  }
  return { ...r, text: answer };
}
$('composer').addEventListener('submit', async (e) => {
  e.preventDefault();
  const s = $('prompt').value.trim();
  if (!s || busy) return;
  $('prompt').value = '';
  await send(s);
  $('prompt').focus();
});
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    showPage('console');
    $('prompt').focus();
  }
  if (e.key === 'Escape' && $('sidebar').classList.contains('open')) {
    menu(false);
    $('open-nav').focus();
  }
});
for (const b of document.querySelectorAll('[data-quick]'))
  b.onclick = () => {
    if (b.dataset.quick === 'brief') send('daily briefing');
    if (b.dataset.quick === 'task') {
      showPage('tasks');
      $('task-name').focus();
    }
    if (b.dataset.quick === 'note') {
      showPage('memory');
      $('note-text').focus();
    }
  };
const welcome = message(
  'assistant',
  'Standing by. Ask me for a briefing, capture a thought, or plan your next block of focus.',
);
const tips = node('div', 'suggestions');
for (const [caption, command] of [
  ['⌁  Show my agenda', 'my agenda'],
  ['+  Plan 30 minutes', 'plan 30 minutes'],
])
  tips.append(btn(caption, '', () => send(command)));
welcome.append(tips);

function renderTasks() {
  const list = $('task-list'),
    filter = $('task-filter').value;
  list.replaceChildren();
  const rows = state.tasks.filter((t) => filter === 'all' || t.done === (filter === 'done'));
  if (!rows.length)
    list.append(
      node(
        'p',
        'empty',
        filter === 'done'
          ? 'No completed tasks yet.'
          : 'No tasks in this view. Add one above to get started.',
      ),
    );
  for (const t of rows) {
    const id = idText('T', t.id),
      row = node('div', 'record' + (t.done ? ' completed' : ''));
    const check = btn(t.done ? '✓' : '', 'checkbox', async () => {
      const r = await send(`${t.done ? 'reopen' : 'done'} ${id}`, { stream: false });
      if (r) toast(r.text);
    });
    check.setAttribute('aria-label', `${t.done ? 'Reopen' : 'Complete'} ${id}: ${t.title}`);
    const body = node('div', 'body');
    body.append(
      node('b', '', t.title),
      node(
        'small',
        '',
        `${id} · ${t.minutes}m · ${t.priority}${t.due !== null ? ' · by ' + new Date(t.due).toLocaleString() : ''}`,
      ),
    );
    row.append(check, body);
    if (t.done)
      row.append(
        btn('Remove', 'mini', async () => {
          if (confirm(`Remove completed task ${id}?`)) {
            const r = await send(`remove ${id}`, { stream: false });
            if (r) toast(r.text);
          }
        }),
      );
    list.append(row);
  }
}
function renderNotes() {
  const q = $('note-search').value.toLowerCase(),
    list = $('note-list');
  list.replaceChildren();
  const notes = state.notes
    .filter((n) => n.text.toLowerCase().includes(q))
    .slice()
    .reverse();
  if (!notes.length)
    list.append(
      node(
        'p',
        'empty',
        q
          ? 'No notes match that search.'
          : 'No saved notes yet. A thought captured here stays in your local memory.',
      ),
    );
  for (const n of notes) {
    const id = idText('N', n.id),
      row = node('div', 'record'),
      body = node('div', 'body');
    body.append(node('b', '', n.text), node('small', '', `${id} · ${new Date(n.at).toLocaleString()}`));
    row.append(
      body,
      btn('Forget', 'mini', async () => {
        if (confirm(`Forget note ${id}?`)) {
          const r = await send(`forget ${id}`, { stream: false });
          if (r) toast(r.text);
        }
      }),
    );
    list.append(row);
  }
}
$('add-task').onsubmit = async (e) => {
  e.preventDefault();
  const title = $('task-name').value.trim();
  if (title.includes('|')) {
    $('task-feedback').textContent = 'Choose a title without the option separator |.';
    return;
  }
  const due = $('task-due').value;
  const r = await send(
    `add task ${title} | ${$('task-minutes').value}m | ${$('task-priority').value}${due ? ' | by ' + due.replace('T', ' ') : ''}`,
    { stream: false },
  );
  if (r) {
    $('task-feedback').textContent = r.text;
    if (r.kind === 'task') {
      $('task-name').value = '';
      $('task-due').value = '';
      $('task-filter').value = 'open';
      renderTasks();
      $('task-name').focus();
    }
  }
};
$('task-filter').onchange = renderTasks;
$('add-note').onsubmit = async (e) => {
  e.preventDefault();
  const r = await send('note: ' + $('note-text').value, { stream: false });
  if (r) {
    $('note-feedback').textContent = r.kind === 'note' ? 'Saved to memory.' : r.text;
    if (r.kind === 'note') {
      $('note-text').value = '';
      $('note-search').value = '';
      renderNotes();
      $('note-text').focus();
    }
  }
};
$('note-search').oninput = renderNotes;
$('plan-form').onsubmit = (e) => {
  e.preventDefault();
  showPage('console');
  send(`plan ${$('plan-minutes').value} minutes`);
};

function showTimer(now = Date.now()) {
  const running = state.timer && state.timer.end > now;
  const sec = running ? Math.ceil((state.timer.end - now) / 1000) : preset * 60;
  const display = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  $('focus-time').textContent = display;
  $('mini-time').textContent = running ? display : '25:00';
  $('mini-label').textContent = running ? state.timer.name : 'Default focus block';
  $('mini-status').textContent = running ? 'ACTIVE' : 'IDLE';
  $('focus-label').textContent = running ? state.timer.name : 'No session running';
  $('focus-status').textContent = running ? 'SESSION ACTIVE' : 'READY TO FOCUS';
  $('focus-toggle').textContent = running ? 'Stop session' : 'Start session';
  $('mini-toggle').setAttribute(
    'aria-label',
    running ? 'Stop focus session' : 'Start 25-minute focus session',
  );
  $('mini-toggle')
    .querySelector('use')
    .setAttribute('href', running ? '#i-stop' : '#i-play');
  for (const b of $('presets').children) {
    b.disabled = !!running;
    b.classList.toggle('selected', Number(b.dataset.min) === preset);
    b.setAttribute('aria-pressed', String(Number(b.dataset.min) === preset));
  }
}
for (const b of $('presets').children)
  b.onclick = () => {
    preset = Number(b.dataset.min);
    showTimer();
  };
async function toggleTimer(mins) {
  const r = await send(
    state.timer && state.timer.end > Date.now() ? 'stop timer' : `timer ${mins}m for Deep focus`,
    { stream: false },
  );
  if (r) toast(r.text);
}
$('focus-toggle').onclick = () => toggleTimer(preset);
$('mini-toggle').onclick = () => toggleTimer(25);
function tick() {
  const now = Date.now();
  if (state.timer && state.timer.end <= now) {
    const text = `Timer finished: ${state.timer.name}.`;
    save({ ...state, timer: null });
    message('assistant', text);
    toast(text);
    say(text);
  }
  showTimer(now);
  $('date-stamp').textContent = new Date(now)
    .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    .toUpperCase();
}
function render() {
  $('task-count').textContent = state.tasks.filter((t) => !t.done).length;
  renderTasks();
  renderNotes();
  showTimer();
}
for (const [title, cmd, hint] of COMMANDS) {
  const b = btn('', 'panel cmd-card', () => compose(cmd));
  b.append(node('strong', '', title), node('small', '', hint), node('code', '', cmd));
  $('commands').append(b);
}
$('download-data').onclick = () => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(state, null, 2) + '\n'], { type: 'application/json' }),
  );
  const a = node('a');
  a.href = url;
  a.download = 'jarvis-workspace.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
function stopMic() {
  if (voiceRecognition) {
    try {
      voiceRecognition.abort();
    } catch {
      /* already stopped */
    }
  }
}
$('mic').onclick = () => {
  if (voiceRecognition) {
    stopMic();
    return;
  }
  if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) {
    toast('Dictation isn’t supported in this browser. Type your command instead.');
    $('prompt').focus();
    return;
  }
  $('voice-dialog').showModal();
};
$('voice-no').onclick = () => $('voice-dialog').close();
$('voice-yes').onclick = () => {
  $('voice-dialog').close();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  try {
    const r = new SR();
    r.continuous = false;
    r.interimResults = false;
    r.lang = navigator.language;
    voiceRecognition = r;
    r.onstart = () => {
      $('mic').classList.add('listening');
      $('mic').setAttribute('aria-label', 'Stop dictation');
      toast('Listening for one command…');
    };
    r.onresult = (e) => {
      compose(e.results[0][0].transcript.slice(0, 1400));
      toast('Review the text, then press Send.');
    };
    r.onerror = () => toast('Dictation was unavailable. You can still type your command.');
    r.onend = () => {
      voiceRecognition = null;
      $('mic').classList.remove('listening');
      $('mic').setAttribute('aria-label', 'Dictate a command');
    };
    r.start();
  } catch {
    voiceRecognition = null;
    toast('Couldn’t open the microphone. Type your command instead.');
  }
};
window.addEventListener('pagehide', stopMic);
showPage(location.hash.slice(1), false);
voiceOptions();
tick();
setInterval(tick, 1000);
try {
  const r = await fetch('./api/status');
  modelEnabled = r.ok && (await r.json()).modelEnabled === true;
} catch {
  /* built-in engine needs no API */
}
$('model-state').textContent = modelEnabled
  ? 'Enabled. Only the question after /ask goes to your local Ollama instance. Model replies are text, never actions.'
  : 'Off. Built-in skills need no model. On your own computer, start Ollama with an installed model, then run JARVIS_MODEL=your-model npm start on loopback. Only explicit /ask questions are sent.';
