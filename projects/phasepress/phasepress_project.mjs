import { keys } from './phasepress_keys.mjs';
import { score, scores } from './phasepress_library.mjs';
import { forms } from './phasepress_catalog.mjs';
export const papers = {
  apricot: ['Apricot', '#f0aa79', '#2e251f'],
  linen: ['Letterpress', '#eee8d7', '#282e25'],
  lagoon: ['Lagoon', '#b1d6cb', '#153c36'],
  lilac: ['Wisteria', '#c8bde0', '#2e263b'],
  cobalt: ['Blueprint', '#263e81', '#f7eed9'],
  moss: ['Pistachio', '#c4cb85', '#29331d'],
  rose: ['Persimmon', '#e9aaa1', '#3e2629'],
  ochre: ['Saffron', '#ebc45f', '#31291b'],
};
export const sceneFrom = (s) => ({
  score: s.id,
  eyebrow: forms[s.key].group + ' / FIELD STUDY',
  title: forms[s.key].headline,
  body: forms[s.key].caption,
  paper: forms[s.key].paper,
  ms: s.ms,
  power: 100,
  layout: 'split',
  trigger: 'load',
  edits: [],
});
export const fresh = () => ({
  version: 1,
  name: 'Volume studies',
  scenes: [sceneFrom(scores[0])],
});
const bounded = (s, n, empty = false) =>
  typeof s === 'string' &&
  s.length <= n &&
  (empty || s.trim().length > 0) &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s);
export function project(input) {
  if (
    !input ||
    input.version !== 1 ||
    !bounded(input.name, 60) ||
    !Array.isArray(input.scenes) ||
    input.scenes.length < 1 ||
    input.scenes.length > 8
  )
    throw Error('Use a v1 project with a name and 1–8 sections.');
  const scenes = input.scenes.map((s) => {
    if (!s || typeof s !== 'object') throw Error('Missing section.');
    const edits = keys(score(s.score), s.edits);
    const trigger = s.trigger === undefined ? 'load' : s.trigger;
    if (!['load', 'scroll', 'still'].includes(trigger))
      throw Error('Unknown playback trigger.');
    const layout = s.layout === undefined ? 'split' : s.layout;
    if (!['split', 'mirror', 'poster'].includes(layout))
      throw Error('Unknown page layout.');
    if (
      !bounded(s.eyebrow, 48, true) ||
      !bounded(s.title, 88) ||
      !bounded(s.body, 240, true) ||
      !Object.hasOwn(papers, s.paper) ||
      !Number.isInteger(s.ms) ||
      s.ms < 800 ||
      s.ms > 8000 ||
      !Number.isInteger(s.power) ||
      s.power < 0 ||
      s.power > 110
    )
      throw Error('Invalid section copy, paper or motion limits.');
    return {
      score: s.score,
      layout,
      trigger,
      edits,
      eyebrow: s.eyebrow,
      title: s.title,
      body: s.body,
      paper: s.paper,
      ms: s.ms,
      power: s.power,
    };
  });
  return { version: 1, name: input.name, scenes };
}
