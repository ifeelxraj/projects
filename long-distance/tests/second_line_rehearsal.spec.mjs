import test from 'node:test';
import assert from 'node:assert/strict';
import { scenes, outcomes } from '../second-line/second_line_cases.mjs';
import { begin, question, decide, debrief } from '../second-line/second_line_rehearsal.mjs';
test('all eight fictional paths separately pause, check an independent route, then protect or wait', () => {
  assert.equal(scenes.size, 4);
  for (const [scene, c] of scenes)
    for (const outcome of outcomes.keys()) {
      let round = begin(scene, outcome);
      const moves = ['hold', 'independent', outcome === 'no-answer' ? 'wait' : 'protect'];
      assert.equal(question(round).context, c.scene);
      for (const id of moves) {
        const q = question(round),
          wrong = q.options.find((o) => o.id !== id);
        assert.throws(() => debrief(round));
        const miss = decide(round, wrong.id);
        assert.ok(!miss.advance && miss.feedback.length > 20);
        assert.equal(miss.round.done, round.done);
        assert.deepEqual(
          decide(miss.round, wrong.id).round.revisited,
          miss.round.revisited,
        );
        assert.deepEqual(
          round.revisited,
          Array.from({ length: round.done }, (_, i) => i),
        );
        const next = decide(miss.round, id);
        assert.equal(next.advance, true);
        round = next.round;
      }
      assert.equal(question(round), null);
      assert.throws(() => decide(round, 'protect'));
      const recap = debrief(round);
      assert.ok(recap.every((s) => s.revisited));
      if (outcome === 'no-answer') assert.match(recap[2].lesson, /unconfirmed/);
      else assert.equal(recap[2].lesson, c.recovery[0]);
    }
});
test('you cannot skip to the final decision or supply a custom incident', () => {
  assert.throws(() => begin('private text'));
  assert.throws(() => begin('new-contact', 'custom address'));
  const round = begin();
  assert.throws(() => decide(round, 'wait'));
  assert.deepEqual(round.revisited, []);
});
