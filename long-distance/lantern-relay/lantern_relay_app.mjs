import { charts, wiring } from './lantern_relay_atlas.mjs';
import {
  table,
  sky,
  indices,
  owner,
  remaining,
  flip,
  pass,
  stamp,
  unstamp,
} from './lantern_relay_table.mjs';
import { $, options, command, report } from '../shared/between_us_forms.mjs';
import { el } from '../shared/between_us_dom.mjs';
import { copyCard, fieldCode, fieldLink } from '../shared/between_us_fieldnotes.mjs';
let t = table();
options(
  $('chart'),
  charts.map(([goal, name], i) => [goal, `${String(i + 1).padStart(3, '0')} · ${name}`]),
);
const clear = copyCard(
  $('copy'),
  $('fallback'),
  () => fieldLink(location.href, 'lantern-relay', 'pass', stamp(pass(t))),
  report,
);
function lamps(id, mask) {
  $(id).replaceChildren(
    ...wiring.map((_, i) => {
      const lit = Boolean(mask & (1 << i));
      return el(
        'li',
        { class: lit ? 'lit' : '', 'aria-label': `Lamp ${i + 1}: ${lit ? 'lit' : 'dark'}` },
        `${lit ? '✦' : '·'} ${i + 1}`,
      );
    }),
  );
}
// Create switches once so keyboard focus survives each flip.
const buttons = wiring.map((mask, i) => {
  const b = el(
    'button',
    {
      type: 'button',
      title: `Changes lamps ${indices(mask)
        .map((j) => j + 1)
        .join(', ')}`,
    },
    `${owner(i) === 'Moon' ? '☾' : '☼'} ${i + 1}`,
  );
  b.addEventListener('click', () => {
    t = flip(t, i);
    render();
  });
  return b;
});
$('bank').replaceChildren(...buttons);
function render() {
  clear();
  $('clue').textContent = '';
  $('chart').value = t.goal;
  const lights = sky(t.keys);
  lamps('goal', t.goal);
  lamps('lights', lights);
  $('seat').textContent = `${t.seat}’s switchboard`;
  const correct = 12 - indices(lights ^ t.goal).length;
  $('progress').textContent = correct + ' / 12 lamps match';
  $('solved').hidden = correct !== 12;
  for (const [i, b] of buttons.entries()) {
    b.disabled = owner(i) !== t.seat;
    b.setAttribute('aria-pressed', String(Boolean(t.keys & (1 << i))));
    b.setAttribute('aria-label', `${owner(i)} switch ${i + 1}: ${b.title}`);
  }
}
$('chart').onchange = () => {
  t = table(Number($('chart').value));
  render();
  report('Fresh chart. Moon has the first turn.');
};
command('swap', () => {
  t = pass(t);
  render();
  report(`Now playing the ${t.seat} seat on this device.`);
});
command('reset', () => {
  t = table(t.goal);
  render();
  report('Chart restarted on this device.');
});
command('hint', () => {
  const left = remaining(t),
    i = left.find((i) => owner(i) === t.seat);
  $('clue').textContent = !left.length
    ? 'Every lamp matches. Try another chart.'
    : i === undefined
      ? 'Your switches are ready. Pass to the other seat.'
      : `Try ${t.seat} switch ${i + 1}. It changes lamps ${indices(wiring[i])
          .map((k) => k + 1)
          .join(', ')}.`;
});
function receive() {
  try {
    const code = fieldCode(location.hash, 'pass');
    t = code === null ? table() : unstamp(code);
    render();
    if (code) report(`Turn received. You play ${t.seat}.`);
  } catch (e) {
    t = table();
    render();
    report(e.message, true);
  }
}
window.addEventListener('hashchange', receive);
receive();
