import { stops } from './sidewalk_post_stops.mjs';
import {
  trails,
  stopById,
  fromStop,
  mark,
  partner,
  complete,
  pack,
  unpack,
} from './sidewalk_post_route.mjs';
import { $, options, command, report } from '../shared/between_us_forms.mjs';
import { el } from '../shared/between_us_dom.mjs';
import { copyCard, fieldCode, fieldLink } from '../shared/between_us_fieldnotes.mjs';
let route = fromStop(stops[0].id),
  at = 0;
const clear = copyCard(
  $('copy'),
  $('fallback'),
  () => fieldLink(location.href, 'sidewalk-post', 'walk', pack(partner(route))),
  report,
);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
function render() {
  clear();
  const stop = stopById(route.ids[at]);
  $('issue').textContent = `${stop.trail} / Stop ${at + 1} of ${route.ids.length}`;
  for (const [key, value] of Object.entries({
    'stop-title': stop.title,
    outside: stop.outside,
    inside: stop.inside,
    reply: stop.reply,
  }))
    $(key).textContent = value;
  const tabs = route.ids.map((id, i) =>
    el(
      'button',
      {
        type: 'button',
        'aria-pressed': String(i === at),
        'aria-label': `Stop ${i + 1}: ${stopById(id).title}`,
        onclick: () => {
          at = i;
          render();
          $('tabs').children[i].focus();
        },
      },
      `${i + 1} · ${stopById(id).title}`,
    ),
  );
  $('tabs').replaceChildren(...tabs);
  const names = ['blue', 'gold'];
  const marked = (seat) => Boolean(route[seat] & (1 << at));
  $('stamps').replaceChildren(
    ...names.map((seat) =>
      el(
        'span',
        { class: 'fn-stamp', 'data-marked': String(marked(seat)) },
        `${cap(seat)}: ${marked(seat) ? 'stamped' : 'not yet'}`,
      ),
    ),
  );
  $('mark').setAttribute('aria-pressed', String(marked(route.seat)));
  $('mark').textContent = marked(route.seat)
    ? `Remove my ${route.seat} stamp`
    : `Add my ${route.seat} stamp`;
  const n = route.ids.filter((_, i) => route.blue & route.gold & (1 << i)).length;
  $('total').textContent = complete(route)
    ? 'Both sets of stamps are in. Your shared walk is complete.'
    : `${n} of ${route.ids.length} stops stamped by both walkers.`;
}
function preview() {
  $('preview').textContent =
    'Your route: ' +
    fromStop($('first').value)
      .ids.map((id) => stopById(id).title)
      .join(' → ');
}
function choices() {
  options(
    $('first'),
    stops.filter((s) => s.trail === $('trail').value).map((s) => [s.id, s.title]),
  );
  preview();
}
options(
  $('trail'),
  trails.map((v) => [v, v]),
);
$('trail').onchange = choices;
$('first').onchange = preview;
choices();
command('start', () => {
  route = fromStop($('first').value);
  at = 0;
  render();
  report('Fresh walk. You have the blue stamp.');
});
command('mark', () => {
  route = mark(route, at);
  render();
});
function receive() {
  try {
    const code = fieldCode(location.hash, 'walk');
    route = code ? unpack(code) : fromStop(stops[0].id);
    const next = route.ids.findIndex((_, i) => !(route[route.seat] & (1 << i)));
    at = Math.max(0, next);
    render();
    if (code) report(`Walk received. You have the ${route.seat} stamp.`);
  } catch (e) {
    route = fromStop(stops[0].id);
    at = 0;
    render();
    report(e.message, true);
  }
}
window.addEventListener('hashchange', receive);
receive();
