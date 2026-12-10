import {
  applyReviewedChange,
  parseBackup,
  prepareRestore,
  readBackupFile,
  timerStatus,
} from './jarvis-backup.mjs';
import { idText, STORAGE_KEY } from './jarvis-state.mjs';

function describe(desk, now, importing) {
  const done = desk.tasks.filter((task) => task.done).length;
  const count = (n, name) => `${n} ${name}${n === 1 ? '' : 's'}`;
  const counts = `${count(desk.tasks.length, 'task')} · ${done} completed\n${count(desk.notes.length, 'note')}`;
  const timer = desk.timer;
  if (!timer) return counts + '\nNo timer';
  const status = timerStatus(timer, now);
  const timing =
    status === 'active'
      ? `ends ${new Date(timer.end).toLocaleString()}`
      : `${status === 'expired' ? 'expired' : 'starts in the future'}${importing ? ' · not restored' : ''}`;
  return `${counts}\nTimer: ${timer.name} (${timing})`;
}

/** No server calls or persistent undo copy. Only the explicit replace/undo controls can write. */
export function mountBackupView({ getDesk, canSave, setDesk }) {
  const el = (id) => document.getElementById(id);
  const chooser = el('choose-backup'),
    input = el('backup-file'),
    dialog = el('backup-dialog');
  const confirm = el('confirm-restore'),
    cancel = el('cancel-restore'),
    undo = el('undo-restore');
  const report = el('backup-report'),
    problem = el('backup-problem');
  let generation = 0,
    pending = null,
    reverse = null;
  const reading = 'Reading backup on this device…';
  const readOnly =
    'Saving is paused. You can inspect this file, but cannot replace this desk. Export your session or restore in a fresh browser profile.';

  function blockRestore(reason) {
    pending = null;
    confirm.disabled = true;
    problem.textContent = reason;
  }
  function clearUndo() {
    reverse = null;
    undo.hidden = true;
  }
  function finish(message) {
    pending = null;
    confirm.disabled = true;
    dialog.close();
    // Do not retain a discarded file's contents in the hidden dialog.
    for (const id of [
      'backup-name',
      'backup-current',
      'backup-incoming',
      'backup-items',
      'backup-problem',
    ])
      el(id).replaceChildren();
    report.textContent = message;
    chooser.focus();
  }
  chooser.onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files[0],
      request = ++generation;
    input.value = ''; // The same file can be reviewed again after cancel, an edit or an error.
    if (dialog.open) finish('Previous preview closed.');
    if (!file) return;
    report.textContent = reading;
    let incoming;
    try {
      incoming = parseBackup(await readBackupFile(file));
    } catch (error) {
      if (request === generation) report.textContent = `Backup not opened. ${error.message}`;
      return;
    }
    if (request !== generation) return;
    const current = getDesk(),
      now = Date.now();
    el('backup-name').textContent = file.name;
    el('backup-current').textContent = describe(current, now, false);
    el('backup-incoming').textContent = describe(incoming, now, true);
    const details = el('backup-details'),
      items = el('backup-items');
    details.open = false;
    items.replaceChildren();
    function item(text) {
      const li = document.createElement('li');
      li.textContent = text;
      items.append(li);
    }
    for (const t of incoming.tasks)
      item(
        `${idText('T', t.id)} · ${t.title} · ${t.done ? 'completed' : 'open'} · ${t.minutes}m · ${t.priority}${t.due === null ? '' : ' · due ' + new Date(t.due).toLocaleString()}`,
      );
    for (const n of incoming.notes) item(`${idText('N', n.id)} · ${n.text}`);
    details.hidden = items.childElementCount === 0;
    blockRestore('');
    if (canSave()) {
      try {
        pending = prepareRestore(incoming, current, localStorage.getItem(STORAGE_KEY), now);
        confirm.disabled = false;
      } catch (error) {
        blockRestore(error.name === 'SecurityError' ? readOnly : error.message);
      }
    } else blockRestore(readOnly);
    report.textContent = '';
    dialog.showModal();
    cancel.focus();
  };
  cancel.onclick = () => finish('Restore canceled. Your workspace was not replaced.');
  dialog.oncancel = (e) => {
    e.preventDefault();
    cancel.click();
  };
  confirm.onclick = () => {
    if (!pending || !dialog.open) return;
    if (!canSave()) {
      blockRestore(readOnly);
      return;
    }
    let applied;
    try {
      applied = applyReviewedChange(pending, getDesk(), localStorage);
    } catch (error) {
      blockRestore(error.message);
      return;
    }
    setDesk(applied.state);
    reverse = applied.reverse;
    undo.hidden = false;
    finish('Workspace restored. You can undo until the next workspace change or reload.');
  };
  undo.onclick = () => {
    if (!reverse) return;
    try {
      if (!canSave()) throw new Error(readOnly);
      const applied = applyReviewedChange(reverse, getDesk(), localStorage);
      setDesk(applied.state);
      clearUndo();
      report.textContent = 'Undo complete. Your previous workspace is back.';
      chooser.focus();
    } catch (error) {
      report.textContent = `Undo not applied. ${error.message}`;
    }
  };
  return {
    changed() {
      if (dialog.open)
        blockRestore(
          'The current desk changed. Cancel and preview the backup again before replacing it.',
        );
      if (reverse) {
        clearUndo();
        report.textContent = 'A later workspace change ended the undo window.';
      }
    },
    leave() {
      generation++; // A slow File read must not reopen a dialog after navigating away.
      if (dialog.open) finish('Restore canceled.');
      else if (report.textContent === reading) report.textContent = '';
    },
  };
}
