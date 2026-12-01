import { TICK, lengths, face } from './common_hours_windows.mjs';
import { el } from '../shared/between_us_dom.mjs';
import { options } from '../shared/between_us_forms.mjs';
import { oneCall, delivery } from './common_hours_delivery.mjs';
export function starts(range, minutes) {
  const span = range.end - range.start,
    duration = minutes * 60000;
  if (
    !lengths.includes(minutes) ||
    ![range.start, range.end].every((v) => Number.isSafeInteger(v) && v % TICK === 0) ||
    span < duration
  )
    throw Error('The call does not fit this window.');
  const steps = (span - duration) / TICK;
  if (steps === 0) return [{ label: 'Only fit', start: range.start }];
  return [
    ...new Map(
      [
        [0, 'At the beginning'],
        [Math.floor(steps / 2), 'Near the middle'],
        [steps, 'At the end'],
      ].filter(([n, label]) => label !== 'Near the middle' || n !== 0),
    ).entries(),
  ].map(([n, label]) => ({ label, start: range.start + n * TICK }));
}
export function offerCard(i, range, minutes, a, b) {
  const choices = starts(range, minutes),
    select = el('select', { 'aria-label': `Call placement for window ${i + 1}` });
  options(
    select,
    choices.map(({ label, start }) => [start, label]),
  );
  const home = el('p'),
    away = el('p');
  const send = delivery(() =>
    oneCall(Number(select.value), minutes, a.zone, b.zone, 'call-preview'),
  );
  const draw = () => {
    send.refresh();
    const start = Number(select.value),
      end = start + minutes * 60000;
    home.textContent = `You: ${face(start, a.zone)} → ${face(end, a.zone)}`;
    away.textContent = `Them: ${face(start, b.zone)} → ${face(end, b.zone)}`;
  };
  select.onchange = draw;
  draw();
  return el(
    'article',
    { class: 'hours-window' },
    el('h3', {}, `Window ${i + 1} · ${(range.end - range.start) / 60000} minutes together`),
    el(
      'details',
      {},
      el('summary', {}, 'Full shared window'),
      el('p', {}, face(range.start, a.zone) + ' → ' + face(range.end, a.zone)),
      el('p', {}, face(range.start, b.zone) + ' → ' + face(range.end, b.zone)),
    ),
    el('label', { class: 'hours-place' }, `Place a ${minutes}-minute call`, select),
    el('div', { class: 'hours-offer', 'aria-live': 'polite' }, home, away),
    send.view,
  );
}
