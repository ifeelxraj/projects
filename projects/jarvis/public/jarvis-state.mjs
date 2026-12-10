import { MAX_TASKS, MAX_MINUTES, POINTS } from './jarvis-planner.mjs';
export const MAX_NOTES = 160;
// Covers every legal v1 desk, even when JSON must escape every label character.
export const MAX_WORKSPACE_SIZE = 2 * 1024 * 1024;
const MAX_ITEM_ID = 1_000_000_000;
export function nextItemId(state) {
  if (state.seq >= MAX_ITEM_ID) throw new Error('This desk has used its entire item ID range.');
  return state.seq + 1;
}
export const STORAGE_KEY = 'jarvis:desk:v1';
export const freshState = () => ({ version: 1, seq: 0, tasks: [], notes: [], timer: null });
export const idText = (prefix, id) => prefix + String(id).padStart(2, '0');
export const clockText = (time) =>
  new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export function label(text, max = 240) {
  if (
    typeof text !== 'string' ||
    !text.trim() ||
    text.trim().length > max ||
    /[\x00-\x1f\x7f]/.test(text)
  ) {
    throw new Error(`Use 1–${max} printable characters.`);
  }
  return text.trim();
}
function timestamp(n) {
  return Number.isSafeInteger(n) && Math.abs(n) <= 8640000000000000;
}

/** Return a clean copy; never silently replace corrupted or newer saved data. */
export function readState(raw, { strictFields = false } = {}) {
  if (raw === null && !strictFields) return freshState();
  if (typeof raw !== 'string' || raw.length > MAX_WORKSPACE_SIZE)
    throw new Error('Unreadable workspace.');
  const s = JSON.parse(raw);
  // A backup is a deliberate replacement, not a migration. Refuse to drop unrecognized fields.
  function fields(record, expected) {
    if (!strictFields) return;
    if (
      !record ||
      typeof record !== 'object' ||
      Array.isArray(record) ||
      Object.keys(record).length !== expected.length ||
      !expected.every((key) => Object.hasOwn(record, key))
    ) {
      throw new Error('The file does not match the Jarvis v1 workspace format.');
    }
  }
  fields(s, ['version', 'seq', 'tasks', 'notes', 'timer']);
  if (
    !s ||
    s.version !== 1 ||
    !Number.isSafeInteger(s.seq) ||
    s.seq < 0 ||
    s.seq > MAX_ITEM_ID ||
    !Array.isArray(s.tasks) ||
    s.tasks.length > MAX_TASKS ||
    !Array.isArray(s.notes) ||
    s.notes.length > MAX_NOTES
  ) {
    throw new Error('Unsupported or damaged workspace.');
  }
  const seen = new Set();
  function id(i) {
    if (!Number.isSafeInteger(i) || i < 1 || i > s.seq || seen.has(i))
      throw new Error('Invalid item ID.');
    seen.add(i);
    return i;
  }
  const tasks = s.tasks.map((t) => {
    fields(t, ['id', 'title', 'minutes', 'priority', 'due', 'done']);
    if (
      !t ||
      !Number.isInteger(t.minutes) ||
      t.minutes < 1 ||
      t.minutes > MAX_MINUTES ||
      typeof t.done !== 'boolean' ||
      typeof t.priority !== 'string' ||
      !Object.hasOwn(POINTS, t.priority) ||
      (t.due !== null && !timestamp(t.due))
    ) {
      throw new Error('Invalid saved task.');
    }
    return {
      id: id(t.id),
      title: label(t.title),
      minutes: t.minutes,
      priority: t.priority,
      due: t.due,
      done: t.done,
    };
  });
  const notes = s.notes.map((n) => {
    fields(n, ['id', 'text', 'at']);
    if (!n || !timestamp(n.at)) throw new Error('Invalid saved note.');
    return { id: id(n.id), text: label(n.text, 1000), at: n.at };
  });
  let timer = null;
  if (s.timer !== null) {
    fields(s.timer, ['name', 'start', 'end']);
    if (
      !s.timer ||
      !timestamp(s.timer.start) ||
      !timestamp(s.timer.end) ||
      s.timer.end <= s.timer.start ||
      s.timer.end - s.timer.start > 86400000
    )
      throw new Error('Invalid saved timer.');
    timer = { name: label(s.timer.name, 80), start: s.timer.start, end: s.timer.end };
  }
  return { version: 1, seq: s.seq, tasks, notes, timer };
}
