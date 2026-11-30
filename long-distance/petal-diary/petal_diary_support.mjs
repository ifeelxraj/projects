import { comforts } from './petal_diary_model.mjs';

const words = [
  'Could we share a warm drink on a call?',
  'I would love your quiet company today.',
  'Could we plan a little rest together?',
  'Want to take a gentle walk on the phone?',
  'A cozy heating-pad break and a hello would mean a lot.',
  'I would love a call when you have a moment.',
];
export function supportRequest(tag) {
  const n = comforts.indexOf(tag);
  if (n < 0) throw new Error('Choose a comfort request.');
  return words[n];
}
