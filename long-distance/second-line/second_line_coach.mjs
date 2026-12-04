import { scenes, outcomes } from './second_line_cases.mjs';
import { steps } from './second_line_rehearsal.mjs';
import { exact } from './second_line_plan.mjs';
export const goals = new Map([
  ['independence', 'Recognize an independent channel'],
  ['waiting', 'Agree what silence means'],
  ['recovery', 'Find the service’s own recovery route'],
]);
export const languages = new Map([
  ['en', 'English'],
  ['hi', 'Hindi'],
  ['hinglish', 'Conversational Hinglish'],
]);
export const example = {
  format: 'second-line/drill-1',
  scene: 'travel-change',
  outcome: 'no-answer',
};
// Deliberately not a generic serializer or chat box. Select words only from the
// public exercise library. In particular, there is no plan argument or DOM access.
export function briefFor({ scene, outcome, done, revisited }, goal, language) {
  if (
    !scenes.has(scene) ||
    !outcomes.has(outcome) ||
    !goals.has(goal) ||
    !languages.has(language) ||
    !Number.isInteger(done) ||
    done < 0 ||
    done > 3 ||
    !Array.isArray(revisited) ||
    revisited.some((i) => !Number.isInteger(i) || i < 0 || i >= 3 || i > done)
  )
    throw Error('Choose a listed practice round, coaching goal and language.');
  const item = scenes.get(scene),
    retry = steps.filter((_, i) => revisited.includes(i));
  return [
    'SECOND LINE / FICTIONAL CALLBACK REHEARSAL',
    'Coach two fictional long-distance partners who want to practice a calm defensive callback. Respond in ' +
      languages.get(language) +
      '. Use only the invented facts below. Do not write an impersonation message, ask for actual contact details, links, credentials, screenshots or codes, or decide whether a real person is trustworthy.',
    '',
    `Scene: ${item.title}. ${item.scene}`,
    `Fictional callback outcome: ${outcomes.get(outcome)}.`,
    `Practice progress: ${done} of 3 decisions completed. Decisions revisited: ${retry.length ? retry.join('; ') : 'none'}.`,
    `Coaching goal: ${goals.get(goal)}.`,
    '',
    'First, give one short debrief and a question each fictional partner can answer. Keep an unexpected change on hold, check independently on a route already known, and leave it on hold if nobody answers. Do not treat a missed call as proof.',
    '',
    'Then recommend a follow-up round by returning ONE JSON object in its own code block. Use exactly the keys format, scene, outcome. Use the literal format second-line/drill-1. Pick a scene and outcome from these lists; try changing one condition so the partners can compare.',
    `scene: ${[...scenes.keys()].join(' | ')}`,
    `outcome: ${[...outcomes.keys()].join(' | ')}`,
    `Example shape: ${JSON.stringify(example)}`,
    'The app only reads those three fixed fields. Do not put prose or personal information in the object.',
  ].join('\n');
}
export function readRecommendation(text) {
  if (
    typeof text !== 'string' ||
    text.length > 1024 ||
    new TextEncoder().encode(text).length > 1024
  )
    throw Error('Use only the short recommendation JSON (up to 1 KiB).');
  const raw = text.trim(),
    fenced = /^```(?:json)?\s*\n([^`]+)\n```$/i.exec(raw);
  let r;
  try {
    r = JSON.parse(fenced ? fenced[1] : raw);
  } catch {
    throw Error('Copy only the JSON object or its single JSON code block, not the chat.');
  }
  if (
    !exact(r, ['format', 'scene', 'outcome']) ||
    r.format !== 'second-line/drill-1' ||
    !scenes.has(r.scene) ||
    !outcomes.has(r.outcome)
  )
    throw Error(
      'Only listed practice scenes and outcomes are supported. Leave out all other fields.',
    );
  return { scene: r.scene, outcome: r.outcome };
}
