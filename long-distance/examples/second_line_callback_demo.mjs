import assert from 'node:assert/strict';
import { schedule, clocks } from '../second-line/second_line_plan.mjs';
import { decode, respond, matchReply } from '../second-line/second_line_cards.mjs';
import { begin, decide, debrief } from '../second-line/second_line_rehearsal.mjs';
import {
  briefFor,
  readRecommendation,
  example,
} from '../second-line/second_line_coach.mjs';
export function callbackDemo() {
  const now = Date.UTC(2030, 0, 1),
    home = 'Asia/Kolkata',
    away = 'Pacific/Auckland';
  const sender = schedule(
    { home, local: '2030-01-08T23:45', minutes: 15, gap: 30, channel: 'saved-call' },
    'sl-' + '06'.repeat(12),
    now,
  );
  const theirCopy = decode(JSON.stringify(sender)),
    reply = respond(theirCopy, 'backup', now);
  assert.equal(matchReply(sender, decode(JSON.stringify(reply))), 'backup');
  const retry = clocks(sender, home, away)[1];
  assert.equal(retry.clocks[1].day, '2030-01-09');
  let round = begin('new-contact', 'no-answer');
  for (const decision of ['rush', 'hold', 'independent', 'wait'])
    round = decide(round, decision).round;
  assert.equal(debrief(round)[0].revisited, true);
  const brief = briefFor(round, 'waiting', 'hinglish');
  assert.match(brief, /Conversational Hinglish/);
  assert.ok(!brief.includes(sender.id));
  const recommended = readRecommendation(JSON.stringify(example));
  assert.equal(begin(recommended.scene, recommended.outcome).done, 0);
  return `Second Line: exact backup reply matched; ${retry.clocks[0].from} / ${retry.clocks[1].from}. Held the unconfirmed change; prepared a fictional Hinglish brief without contacting Claude.`;
}
