import { copyText, revealCopy } from '../shared/between_us_share.mjs';
import { scenes, outcomes } from './second_line_cases.mjs';
import {
  briefFor,
  example,
  goals,
  languages,
  readRecommendation,
} from './second_line_coach.mjs';
export function coachDesk({ $, options, drill }) {
  options($('coach-goal'), goals, 'independence');
  options($('coach-language'), languages, 'en');
  let pending = null;
  function clearBrief() {
    const had = $('coach-text').value !== '';
    $('coach-text').value = '';
    $('brief-box').hidden = true;
    if (had)
      $('brief-note').textContent = 'The practice settings changed. Preview a fresh brief.';
  }
  function clearReply() {
    pending = null;
    $('coach-apply').disabled = true;
    $('reply-note').textContent = '';
  }
  $('coach-goal').onchange = $('coach-language').onchange = clearBrief;
  $('coach-generate').onclick = () => {
    const text = briefFor(
      drill.current(),
      $('coach-goal').value,
      $('coach-language').value,
    );
    $('brief-box').hidden = false;
    $('coach-text').value = text;
    $('coach-text').focus();
    $('brief-note').textContent =
      'Preview ready. Nothing sent. Copy only if you want to use your own Claude chat.';
  };
  $('coach-copy').onclick = async () => {
    const field = $('coach-text'),
      text = field.value;
    if (!text) return;
    const copied = await copyText(text);
    if (field.value !== text) return;
    if (!copied) revealCopy(field, text);
    $('brief-note').textContent = copied
      ? 'Fictional brief copied. Paste it manually in your own chat if you choose.'
      : 'Clipboard unavailable. The brief is selected; copy it manually.';
  };
  $('coach-sample').onclick = () => {
    clearReply();
    $('coach-reply').value = JSON.stringify(example, null, 2);
    $('reply-note').textContent =
      'Local example loaded, not a live model response. Check it before opening.';
  };
  $('coach-reply').oninput = clearReply;
  $('coach-check').onclick = () => {
    clearReply();
    try {
      pending = readRecommendation($('coach-reply').value);
      $('reply-note').textContent =
        `Available rehearsal: ${scenes.get(pending.scene).title} · ${outcomes.get(pending.outcome)}. Your current round has not changed.`;
      $('coach-apply').disabled = false;
    } catch (e) {
      $('reply-note').textContent = e.message;
    }
  };
  $('coach-apply').onclick = () => {
    if (!pending) return;
    const { scene, outcome } = pending;
    $('coach-reply').value = '';
    clearReply();
    drill.start(scene, outcome);
    $('reply-note').textContent =
      'Opened the reviewed fictional round only. Your plan was not changed.';
  };
  return () => {
    clearBrief();
    clearReply();
  };
}
