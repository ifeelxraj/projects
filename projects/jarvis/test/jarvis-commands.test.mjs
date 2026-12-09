import test from 'node:test';
import assert from 'node:assert/strict';
import { respond } from '../public/jarvis-engine.mjs';
import { freshState, readState } from '../public/jarvis-state.mjs';
const when = new Date(2025, 0, 31, 9, 0, 0).getTime();
const ask = (s, cmd) => respond(cmd, s, when);

test('task capture, month rollover, deterministic plan, completion and reopening', () => {
  const empty = freshState();
  let s = ask(empty, 'Hey Jarvis, add task Read report | 20m | high | by tomorrow 10:30').state;
  assert.equal(empty.tasks.length, 0);
  assert.deepEqual(s.tasks[0], {
    id: 1,
    title: 'Read report',
    priority: 'high',
    minutes: 20,
    due: new Date(2025, 1, 1, 10, 30).getTime(),
    done: false,
  });
  s = ask(s, 'task Triage | 10m | by today 09:12').state;
  const r = ask(s, 'plan my next 30 minutes');
  assert.equal(r.state, s);
  assert.deepEqual(
    r.plan.steps.map((t) => t.id),
    [2, 1],
  );
  assert.match(ask(s, 'brief me').text, /Due today or overdue:\n○ T02/);
  const done = ask(s, 'done T01').state;
  assert.equal(done.tasks[0].done, true);
  assert.equal(s.tasks[0].done, false);
  assert.equal(ask(done, 'done T01').state, done);
  assert.equal(ask(done, 'reopen T01').state.tasks[0].done, false);
  assert.equal(ask(done, 'remove T01').state.tasks.length, 1);
});

test('malformed options, impossible dates, unsupported requests and unknown IDs do not write', () => {
  const s = freshState();
  for (const cmd of [
    'add task X | 0m',
    'add task X | 310m',
    'add task X | high | high',
    'add task X | by 2025-02-29',
    'add task X | by tomorrow 24:00',
    'add task X | by next someday',
    'done T04',
    '/ask Explain probability',
    'compose something unusual',
  ]) {
    const r = ask(s, cmd);
    assert.equal(r.state, s);
    assert.ok(['error', 'ask', 'unknown'].includes(r.kind));
  }
});

test('notes match case-insensitively, keep punctuation, and are forgotten only by ID', () => {
  let s = ask(freshState(), 'note: Map <draft> & checklist').state;
  s = ask(s, 'remember Bring tea').state;
  assert.equal(ask(s, 'find notes MAP').text, 'N01 · Map <draft> & checklist');
  assert.match(ask(s, 'list notes').text, /N02 · Bring tea\nN01/);
  assert.match(ask(s, 'search notes absent').text, /No notes/);
  assert.equal(ask(s, 'forget N99').state, s);
  assert.deepEqual(
    ask(s, 'forget N01').state.notes.map((n) => n.id),
    [2],
  );
});

test('a running timer cannot be silently replaced; expiry and cancel are distinct', () => {
  const s = ask(freshState(), 'start a timer for 2 minutes for Break').state;
  assert.equal(s.timer.end - when, 120000);
  assert.equal(s.timer.name, 'Break');
  assert.equal(ask(s, 'timer 1h').kind, 'error');
  assert.equal(ask(s, 'timer 1h').state, s);
  assert.match(respond('timer status', s, when + 119100).text, /1 seconds?/);
  assert.match(respond('timer', s, when + 120000).text, /No timer/);
  assert.equal(ask(s, 'stop timer').state.timer, null);
  assert.equal(ask(freshState(), 'timer 25h').kind, 'error');
});

test('natural calculator command translates typographical operators', () => {
  assert.equal(ask(freshState(), 'calculate 12 × (8 − 3)').text, '12 × (8 − 3) = 60');
});

test('storage decoder rejects unknown version or duplicates without mutating a good workspace', () => {
  let s = ask(freshState(), 'add task Plan').state;
  s = ask(s, 'note: Copy').state;
  s = ask(s, 'timer 20s').state;
  assert.deepEqual(readState(JSON.stringify(s)), s);
  assert.deepEqual(readState(null), freshState());
  for (const raw of [
    '{',
    JSON.stringify({ ...s, version: 0 }),
    JSON.stringify({ ...s, notes: [{ ...s.notes[0], id: 1 }] }),
    JSON.stringify({ ...s, timer: { ...s.timer, end: when - 1 } }),
  ])
    assert.throws(() => readState(raw));
});
