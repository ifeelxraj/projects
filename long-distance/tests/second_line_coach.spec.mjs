import test from 'node:test';
import assert from 'node:assert/strict';
import {
  briefFor,
  example,
  goals,
  languages,
  readRecommendation,
} from '../second-line/second_line_coach.mjs';
import { begin, decide } from '../second-line/second_line_rehearsal.mjs';
import { outcomes, scenes } from '../second-line/second_line_cases.mjs';
test('brief composes public labels only, even with unrelated private fields on a round', () => {
  const r = decide(decide(begin('sign-in', 'not-requested'), 'rush').round, 'hold').round;
  const p = briefFor(
    {
      ...r,
      plan: { id: 'sl-not-for-the-coach', start: '2030-01-09', zone: 'Asia/Kolkata' },
      contact: 'private-test-sentinel',
    },
    'recovery',
    'hinglish',
  );
  assert.match(p, /Conversational Hinglish/);
  assert.match(p, /1 of 3 decisions completed\. Decisions revisited: Pause the change/);
  assert.doesNotMatch(p, /sl-not-for-the-coach|2030-01|Kolkata|private-test-sentinel/);
  for (const change of [
    { scene: 'custom' },
    { outcome: 'custom' },
    { done: -1 },
    { revisited: ['custom'] },
  ])
    assert.throws(() => briefFor({ ...r, ...change }, 'recovery', 'hi'));
  assert.throws(() => briefFor(r, 'free text', 'en'));
  assert.throws(() => briefFor(r, 'waiting', 'free text'));
});
test('every listed rehearsal, goal and language makes a usable fictional coaching contract', () => {
  for (const scene of scenes.keys())
    for (const outcome of outcomes.keys())
      for (const goal of goals.keys())
        for (const lang of languages.keys()) {
          const p = briefFor(begin(scene, outcome), goal, lang);
          assert.ok(
            p.includes(scenes.get(scene).scene) &&
              p.includes(languages.get(lang)) &&
              p.includes(goals.get(goal)),
          );
          assert.ok(p.includes(JSON.stringify(example)));
        }
});
test('recommendations accept only two vetted choices and a known version, not advice or a command', () => {
  for (const scene of scenes.keys())
    for (const outcome of outcomes.keys()) {
      const json = JSON.stringify({ ...example, scene, outcome });
      for (const s of [json, '```json\n' + json + '\n```'])
        assert.deepEqual(readRecommendation(s), { scene, outcome });
    }
  for (const r of [
    { ...example, format: 'future' },
    { ...example, scene: 'toString' },
    { ...example, extra: 'do something' },
    { ...example, outcome: 'custom' },
    { ...example, plan: {} },
  ])
    assert.throws(() => readRecommendation(JSON.stringify(r)));
  for (const raw of [
    'hello ' + JSON.stringify(example),
    '界'.repeat(400),
    '<anything>',
    '[]',
  ])
    assert.throws(() => readRecommendation(raw));
});
