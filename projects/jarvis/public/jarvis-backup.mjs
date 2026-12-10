/** Local v1 backup review. Preparation never writes; confirmation/undo use one guarded storage write. */
import { MAX_WORKSPACE_SIZE, readState, STORAGE_KEY } from './jarvis-state.mjs';

const CHANGED = 'Your workspace changed. Nothing was replaced. Review the backup again.';

export async function readBackupFile(file) {
  if (
    !file ||
    !Number.isSafeInteger(file.size) ||
    file.size < 1 ||
    file.size > MAX_WORKSPACE_SIZE
  ) {
    throw new Error('Choose a nonempty Jarvis JSON backup of at most 2 MiB.');
  }
  let bytes;
  try {
    bytes = await file.arrayBuffer();
  } catch {
    throw new Error('Could not read the selected file.');
  }
  if (bytes.byteLength !== file.size)
    throw new Error('The selected file changed while being read.');
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('The backup must be UTF-8 JSON.');
  }
}

export function timerStatus(timer, now) {
  if (timer === null) return 'none';
  if (timer.end <= now) return 'expired';
  return timer.start > now ? 'future' : 'active';
}

function keepActiveTimer(state, now) {
  return state.timer && timerStatus(state.timer, now) !== 'active'
    ? { ...state, timer: null }
    : state;
}

export function parseBackup(text) {
  try {
    return readState(text, { strictFields: true });
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('The backup is not valid JSON.');
    throw error;
  }
}

export function prepareRestore(incoming, current, storedRaw, now = Date.now()) {
  // A storage event from a peer tab might not yet have reached this tab. Compare normalized values,
  // and then keep the exact original storage string for the final check and one-step undo.
  if (JSON.stringify(readState(storedRaw)) !== JSON.stringify(readState(JSON.stringify(current)))) {
    throw new Error(CHANGED);
  }
  const after = keepActiveTimer(incoming, now);
  return { before: current, beforeRaw: storedRaw, after, afterRaw: JSON.stringify(after) };
}

/** Both replace and undo use this path. A failed read/write never changes in-memory state. */
export function applyReviewedChange(change, current, storage, now = Date.now()) {
  let latest;
  try {
    latest = storage.getItem(STORAGE_KEY);
  } catch {
    throw new Error('Browser storage is unavailable. Nothing was replaced.');
  }
  if (current !== change.before || latest !== change.beforeRaw) throw new Error(CHANGED);
  // Do not revive a timer that expired while the preview was open or while undo was available.
  const next = keepActiveTimer(change.after, now);
  const raw = next === change.after ? change.afterRaw : JSON.stringify(next);
  try {
    if (raw === null)
      storage.removeItem(STORAGE_KEY); // An initially empty, never-saved desk.
    else storage.setItem(STORAGE_KEY, raw);
  } catch {
    throw new Error('Could not save the replacement. The current workspace was kept.');
  }
  return {
    state: next,
    reverse: { before: next, beforeRaw: raw, after: current, afterRaw: latest },
  };
}
