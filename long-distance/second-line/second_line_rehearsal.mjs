import { scenes, outcomes } from './second_line_cases.mjs';
export const steps = ['Pause the change', 'Switch routes', 'Choose the next step'];
const hold = [
  'Leave the change paused. Try the agreed backup window without treating silence as consent.',
  'Go ahead because nobody objected.',
  'A missed call is not consent, proof of compromise or proof of an emergency. The safe default here is to wait.',
];
export function begin(scene = 'new-contact', outcome = 'no-answer') {
  if (!scenes.has(scene) || !outcomes.has(outcome))
    throw Error('Choose a listed fictional rehearsal.');
  return { scene, outcome, done: 0, revisited: [] };
}
export function question(round) {
  const c = scenes.get(round.scene);
  if (round.done === 3) return null;
  const rows = [
    {
      ask: 'What can wait?',
      context: c.scene,
      answers: c.hold,
      good: 'hold',
      other: 'rush',
      first: false,
      lesson: 'The requested change stays on hold.',
    },
    {
      ask: 'Where will you check?',
      context: 'Your partner may be far away. You still control how you get back in touch.',
      answers: c.route,
      good: 'independent',
      other: 'same-source',
      first: true,
      lesson: 'Check on a route established before this request.',
    },
    round.outcome === 'no-answer'
      ? {
          ask: 'The known route goes unanswered. What now?',
          context: 'There is no independent confirmation yet.',
          answers: hold,
          good: 'wait',
          other: 'assume',
          first: false,
          lesson:
            'No answer means still unconfirmed. The backup window is an invitation, not a deadline.',
        }
      : {
          ask: 'Your partner says they did not request this. What now?',
          context:
            'You reconnected by a previously agreed route. The original request is still untrusted.',
          answers: c.recovery,
          good: 'protect',
          other: 'proceed',
          first: true,
          lesson: c.recovery[0],
        },
  ];
  const row = rows[round.done];
  const yes = { id: row.good, label: row.answers[0] },
    no = { id: row.other, label: row.answers[1] };
  return { ...row, options: row.first ? [yes, no] : [no, yes] };
}
export function decide(round, id) {
  const q = question(round);
  if (!q || !q.options.some((x) => x.id === id))
    throw Error('Choose an answer for the current step.');
  if (id === q.good)
    return { round: { ...round, done: round.done + 1 }, advance: true, feedback: q.lesson };
  const revisited = [...new Set([...round.revisited, round.done])];
  return { round: { ...round, revisited }, advance: false, feedback: q.answers[2] };
}
export function debrief(round) {
  if (round.done !== 3) throw Error('Finish the three practice decisions first.');
  return steps.map((label, i) => ({
    label,
    lesson: question({ ...round, done: i }).lesson,
    revisited: round.revisited.includes(i),
  }));
}
