import { focusPlan, MAX_TASKS, MAX_MINUTES, POINTS } from './jarvis-planner.mjs';
import { calculate } from './jarvis-math.mjs';
import { idText, label, clockText, MAX_NOTES, nextItemId } from './jarvis-state.mjs';

export const COMMANDS = Object.freeze([
  ['Daily briefing', 'daily briefing', 'See open tasks, deadlines and your timer.'],
  [
    'Capture a task',
    'add task Sketch the launch page | 25m | high',
    'Add optional minutes, priority and a deadline after |.',
  ],
  ['Plan a block', 'plan 30 minutes', 'Fit the most priority points before deadlines.'],
  ['Save a thought', 'note: Revisit the launch checklist', 'Keep a note in this browser.'],
  ['Search memory', 'find notes launch', 'Search the words inside your notes.'],
  ['Start a timer', 'timer 25m for Deep work', 'Run one timer; it won’t replace an active one.'],
  ['Finish a task', 'done T01', 'Mark a task complete by its ID.'],
  ['Do the math', 'calculate (75 - 15) / 4', 'Parentheses and ordinary arithmetic.'],
]);
const taskId = (n) => idText('T', n),
  noteId = (n) => idText('N', n);
const taskLine = (t) =>
  `${t.done ? '✓' : '○'} ${taskId(t.id)} · ${t.title} · ${t.minutes}m · ${t.priority}${t.due === null ? '' : ' · due ' + new Date(t.due).toLocaleString()}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function dueTime(text, now) {
  const m = /^(today|tomorrow|\d{4}-\d{2}-\d{2})(?: (?:at )?(\d{2}):(\d{2}))?$/i.exec(text);
  if (!m) throw new Error('Use “by today 17:00”, “by tomorrow”, or “by YYYY-MM-DD HH:MM”.');
  const date = new Date(now);
  if (/^tomorrow$/i.test(m[1])) date.setDate(date.getDate() + 1);
  if (m[1].includes('-')) {
    const [y, mo, d] = m[1].split('-').map(Number);
    if (y < 1000 || mo < 1 || mo > 12 || d < 1 || d > 31) throw new Error('Invalid deadline date.');
    date.setFullYear(y, mo - 1, d);
    if (date.getMonth() !== mo - 1 || date.getDate() !== d) throw new Error('Invalid deadline date.');
  }
  const h = Number(m[2] ?? 23),
    min = Number(m[3] ?? 59);
  if (h > 23 || min > 59) throw new Error('Use a 24-hour time, 00:00–23:59.');
  date.setHours(h, min, 0, 0);
  if (date.getHours() !== h || date.getMinutes() !== min)
    throw new Error('That local time does not exist.');
  return date.getTime();
}

function newTask(text, seq, now) {
  const [name, ...opts] = text.split('|').map((x) => x.trim());
  const t = { id: seq, title: label(name), minutes: 15, priority: 'normal', due: null, done: false };
  const seen = new Set();
  for (const opt of opts) {
    const o = opt.toLowerCase();
    let key;
    if (/^\d+\s*(?:m|min|mins|minutes?)$/.test(o)) {
      key = 'minutes';
      t.minutes = parseInt(o, 10);
      if (t.minutes < 1 || t.minutes > MAX_MINUTES)
        throw new Error(`Task duration must be 1–${MAX_MINUTES} minutes.`);
    } else if (Object.hasOwn(POINTS, o)) {
      key = 'priority';
      t.priority = o;
    } else if (o.startsWith('by ')) {
      key = 'due';
      t.due = dueTime(o.slice(3), now);
    } else throw new Error('Example: add task Read brief | 20m | high | by today 17:00');
    if (seen.has(key)) throw new Error(`Give each task only one ${key}.`);
    seen.add(key);
  }
  return t;
}

/** Pure transition. A rejected, unknown or read-only command cannot modify state. */
export function respond(input, state, now = Date.now()) {
  const reply = (kind, text, next = state, extra = {}) => ({ kind, text, state: next, ...extra });
  try {
    let s = label(input, 1400)
      .replace(/^(?:hey\s+)?jarvis[,!:]?\s+/i, '')
      .trim();
    const l = s.toLowerCase().replace(/[?.!]+$/, '');
    let m;
    if (/^(help|\/help|commands|what can you do)$/.test(l)) {
      return reply(
        'help',
        COMMANDS.map(([name, cmd]) => `${name}: ${cmd}`).join('\n') +
          '\nAlso: list tasks, list notes, reopen T01, timer status, stop timer, time, date.',
      );
    }
    if (/^(hi|hey|hello|hello jarvis)$/.test(l))
      return reply(
        'hello',
        'At your service. Ask for a daily briefing, capture a task, or tell me how long you have to focus.',
      );
    if (
      /^(daily brief(?:ing)?|brief(?:ing)?|brief me|what(?:’s|\x27s| is) on my agenda|my agenda)$/.test(
        l,
      )
    ) {
      const open = state.tasks.filter((t) => !t.done),
        today = new Date(now).toDateString();
      const due = open
        .filter((t) => t.due !== null && (t.due < now || new Date(t.due).toDateString() === today))
        .sort((a, b) => a.due - b.due || a.id - b.id);
      const timer =
        state.timer && state.timer.end > now
          ? `“${state.timer.name}” has ${plural(Math.ceil((state.timer.end - now) / 60000), 'minute')} left.`
          : 'No active timer.';
      return reply(
        'brief',
        `${plural(open.length, 'open task')}, ${plural(state.notes.length, 'saved note')}. ${timer}\n${due.length ? 'Due today or overdue:\n' + due.map(taskLine).join('\n') : 'Nothing is due today or overdue.'}`,
      );
    }
    if ((m = /^(?:add (?:a )?task|task|remind me to)\s*[:：]?\s+(.+)$/i.exec(s))) {
      if (state.tasks.length >= MAX_TASKS)
        throw new Error('Your queue is full. Remove a finished task before adding another.');
      const t = newTask(m[1], nextItemId(state), now);
      return reply(
        'task',
        `Added ${taskId(t.id)}: ${t.title}. ${t.minutes} minutes, ${t.priority} priority.${t.due ? ' Due ' + new Date(t.due).toLocaleString() + '.' : ''}`,
        { ...state, seq: t.id, tasks: [...state.tasks, t] },
      );
    }
    if (/^(?:list |show (?:my )?)?(?:tasks|task queue)$/.test(l))
      return reply(
        'tasks',
        state.tasks.length
          ? state.tasks.map(taskLine).join('\n')
          : 'Your queue is empty. Try “add task Read the brief | 15m”.',
      );
    if ((m = /^(done|complete|reopen|remove)\s+(?:task\s+)?[t#]?(\d+)$/i.exec(s))) {
      const id = Number(m[2]),
        t = state.tasks.find((t) => t.id === id);
      if (!t) throw new Error('No task has that ID. Try “list tasks”.');
      if (m[1].toLowerCase() === 'remove') {
        if (!t.done) throw new Error('Mark the task done before removing it.');
        return reply('task', `Removed ${taskId(id)}.`, {
          ...state,
          tasks: state.tasks.filter((x) => x.id !== id),
        });
      }
      const done = m[1].toLowerCase() !== 'reopen';
      if (t.done === done)
        return reply('task', `${taskId(id)} was already ${done ? 'complete' : 'open'}.`);
      return reply('task', `${done ? 'Completed' : 'Reopened'} ${taskId(id)}: ${t.title}.`, {
        ...state,
        tasks: state.tasks.map((x) => (x.id === id ? { ...x, done } : x)),
      });
    }
    if ((m = /^(?:plan(?: my next)?|focus plan)\s+(\d{1,4})\s*(?:m|min|mins|minutes?)$/i.exec(s))) {
      const plan = focusPlan(state.tasks, Number(m[1]), now);
      if (!plan.steps.length)
        return reply(
          'plan',
          state.tasks.some((t) => !t.done)
            ? 'No open task fits the whole block before its deadline. Try more time or a shorter task.'
            : 'Add a task first, then ask me to plan a focus block.',
          state,
          { plan },
        );
      return reply(
        'plan',
        `${plan.used} of ${plan.minutes} minutes planned · ${plural(plan.score, 'priority point')}.\n` +
          plan.steps
            .map((t) => `${clockText(t.start)} → ${clockText(t.end)}   ${taskId(t.id)} · ${t.title}`)
            .join('\n') +
          '\nNothing was booked or marked done.',
        state,
        { plan },
      );
    }
    if ((m = /^(?:note\s*:\s*|(?:save (?:a )?note|take a note|remember)\s*:?\s+)(.+)$/i.exec(s))) {
      if (state.notes.length >= MAX_NOTES) throw new Error('Memory is full. Forget a note by ID first.');
      const n = { id: nextItemId(state), text: label(m[1], 1000), at: now };
      return reply('note', `Filed ${noteId(n.id)} in memory: ${n.text}`, {
        ...state,
        seq: n.id,
        notes: [...state.notes, n],
      });
    }
    if (
      /^(?:list |show (?:my )?)?notes$/.test(l) ||
      (m = /^(?:find notes(?: about)?|search notes)\s+(.+)$/i.exec(s))
    ) {
      const query = m?.[1]?.toLowerCase() || '';
      const found = state.notes
        .filter((n) => n.text.toLowerCase().includes(query))
        .slice()
        .reverse();
      return reply(
        'notes',
        found.length
          ? found.map((n) => `${noteId(n.id)} · ${n.text}`).join('\n')
          : query
            ? 'No notes match that search.'
            : 'Memory is empty. Try “note: Check the prototype on Friday”.',
      );
    }
    if ((m = /^forget\s+(?:note\s+)?n(\d+)$/i.exec(s))) {
      const id = Number(m[1]);
      if (!state.notes.some((n) => n.id === id)) throw new Error('No note has that ID.');
      return reply('note', `Forgot ${noteId(id)}.`, {
        ...state,
        notes: state.notes.filter((n) => n.id !== id),
      });
    }
    if (
      (m =
        /^(?:start (?:a )?timer(?: for)?|timer)\s+(\d{1,5})\s*(s|sec(?:ond)?s?|m|min(?:ute)?s?|h|hours?)(?:\s+for\s+(.+))?$/i.exec(
          s,
        ))
    ) {
      if (state.timer && state.timer.end > now)
        throw new Error('A timer is already running. Use “stop timer” before starting another.');
      const amount = Number(m[1]),
        unit = m[2][0].toLowerCase();
      const ms = amount * { s: 1000, m: 60000, h: 3600000 }[unit];
      if (ms <= 0 || ms > 86400000) throw new Error('Choose a timer from 1 second to 24 hours.');
      const timer = { name: label(m[3] || 'Focus session', 80), start: now, end: now + ms };
      return reply('timer', `Timer set: ${timer.name}. Ends at ${clockText(timer.end)}.`, {
        ...state,
        timer,
      });
    }
    if (/^(?:stop|cancel) (?:the )?timer$/.test(l))
      return reply(
        'timer',
        state.timer ? 'Timer stopped.' : 'No timer is running.',
        state.timer ? { ...state, timer: null } : state,
      );
    if (/^(timer|timer status|time left)$/.test(l))
      return reply(
        'timer',
        state.timer && state.timer.end > now
          ? `${state.timer.name}: ${plural(Math.ceil((state.timer.end - now) / 1000), 'second')} remaining.`
          : 'No timer is running.',
      );
    if ((m = /^(?:calculate|calc|what is)\s+([\d\s.()+*/÷×−-]+)\??$/i.exec(s))) {
      const expr = m[1].trim().replaceAll('÷', '/').replaceAll('×', '*').replaceAll('−', '-');
      return reply('math', `${m[1].trim()} = ${calculate(expr)}`);
    }
    if (/^(time|what time is it|current time)$/.test(l))
      return reply('clock', `It’s ${clockText(now)} on this device.`);
    if (/^(date|what(?:’s|\x27s| is) the date|today(?:’s|\x27s) date)$/.test(l))
      return reply('clock', new Date(now).toLocaleDateString([], { dateStyle: 'full' }));
    if ((m = /^\/ask\s+(.+)$/i.exec(s)))
      return reply('ask', 'This request needs a configured local language model.', state, {
        question: label(m[1], 1200),
      });
    return reply(
      'unknown',
      'I didn’t recognize that local command. Try “help” for examples. For an open-ended question, use /ask with a configured local model.',
    );
  } catch (error) {
    return reply('error', error.message || 'I couldn’t process that command.');
  }
}
