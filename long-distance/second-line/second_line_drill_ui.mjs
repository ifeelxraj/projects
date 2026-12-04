import { el } from '../shared/between_us_dom.mjs';
import { scenes, outcomes } from './second_line_cases.mjs';
import { begin, question, decide, debrief, steps } from './second_line_rehearsal.mjs';
export function drillDesk({ $, options, changed = () => {} }) {
  let round;
  options(
    $('drill-scene'),
    [...scenes].map(([k, c]) => [k, c.title]),
    'new-contact',
  );
  options($('drill-outcome'), outcomes, 'no-answer');
  function render() {
    const q = question(round);
    $('drill-step').textContent = q
      ? `Decision ${round.done + 1} / 3 · ${steps[round.done]}`
      : 'Practice debrief · 3 / 3';
    $('drill-q').textContent = q ? q.ask : 'What you can carry into a real call';
    $('drill-context').textContent = q
      ? q.context
      : 'These are rehearsal decisions, not findings about a real message, person or account.';
    const area = $('drill-options');
    area.replaceChildren();
    if (q) {
      for (const answer of q.options) {
        const b = el('button', { type: 'button', 'data-answer': answer.id }, answer.label);
        b.addEventListener('click', () => {
          const result = decide(round, answer.id);
          round = result.round;
          if (result.advance) {
            render();
            $('drill-q').focus();
          } else {
            b.setAttribute('aria-describedby', 'drill-feedback');
          }
          const message = $('drill-feedback');
          message.dataset.kind = result.advance ? 'next' : 'retry';
          message.textContent =
            result.feedback + (result.advance ? '' : ' Try the other decision.');
          changed(round);
        });
        area.append(b);
      }
    } else {
      const list = el('ol', { class: 'debrief' });
      for (const d of debrief(round))
        list.append(el('li', {}, el('strong', {}, d.label + ' · '), d.lesson));
      area.append(list);
    }
  }
  function start(scene, outcome, focus = true) {
    round = begin(scene, outcome);
    $('drill-scene').value = scene;
    $('drill-outcome').value = outcome;
    $('drill-feedback').textContent = '';
    render();
    if (focus) $('drill-q').focus();
    changed(round);
  }
  const selected = () => start($('drill-scene').value, $('drill-outcome').value, false);
  $('drill-scene').onchange = selected;
  $('drill-outcome').onchange = selected;
  $('drill-restart').onclick = () => start(round.scene, round.outcome);
  selected();
  return { current: () => round, start };
}
