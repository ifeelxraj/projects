import { routes, chapters, lookup } from './halfway_home_atlas.mjs';
import { compassKey } from './halfway_home_keys.mjs';
import { passport } from './halfway_home_passport.mjs';
import { turnLog } from './halfway_home_log.mjs';
import { cue } from './halfway_home_guide.mjs';
import { districts } from './halfway_home_places.mjs';
import { find, menu, pace, paces } from './halfway_home_finder.mjs';
import { cell, address, signal, bearings, seats, where } from './halfway_home_signals.mjs';
import { $, command, options, report, submit } from '../shared/between_us_forms.mjs';
import { el } from '../shared/between_us_dom.mjs';
import { copyCard, fieldLink, followPostcards } from '../shared/between_us_fieldnotes.mjs';
import { ticket, openTicket } from './halfway_home_mail.mjs';
let route = routes[0],
  pair = route.start,
  seat = 0;
const clearCopy = copyCard(
  $('copy-turn'),
  $('turn-link'),
  () => fieldLink(location.href, 'halfway-home', 'journey', ticket(route, pair, 1 - seat)),
  report,
);
const log = turnLog(),
  book = passport();
function stamps() {
  try {
    const ids = book.read();
    $('stamps').textContent = ids.length
      ? `${ids.length} of ${routes.length} routes stamped. On this line: ${ids.filter((id) => id.split('-')[0] === route.key).length} of ${menu(route.key).length}.`
      : 'No routes stamped on this device.';
    $('stamp').disabled = pair !== route.goal || ids.includes(route.id);
    $('erase').disabled = !ids.length;
  } catch (e) {
    $('stamps').textContent = 'Passport unavailable. You can still play or pass a ticket.';
    $('stamp').disabled = true;
    $('erase').disabled = false;
  }
}
command('stamp', () => {
  book.stamp(route, pair);
  stamps();
  report('Arrival stamped on this device only.');
});
command('erase', () => {
  if (!confirm('Erase all Halfway Home arrival stamps from this device?')) return;
  book.erase();
  stamps();
  report('Device passport cleared.');
});
const arrows = ['↑', '→', '↓', '←'];
options(
  $('line'),
  chapters.map((k) => [k, districts[k].title]),
);
options($('pace'), paces);
const buttons = bearings.map((text, i) =>
  el(
    'button',
    { type: 'button', 'aria-label': `Send ${text}`, onclick: () => move(i) },
    `${arrows[i]} ${text}`,
  ),
);
$('signals').replaceChildren(...buttons);
// Scope arrows to the map, never the route selector, typing or normal page scrolling.
$('map-card').addEventListener('keydown', (event) => {
  const d = compassKey(event);
  if (d === null || pair === route.goal) return;
  event.preventDefault();
  move(d);
});
function draw() {
  clearCopy();
  $('cue-text').textContent = '';
  $('undo').disabled = !log.recent().length;
  $('recent').textContent = log.recent().length
    ? 'Latest local signals: ' +
      log
        .recent()
        .map((d) => bearings[d])
        .join(' → ')
    : 'No signals from this seat yet.';
  const at = cell(pair, seat),
    goal = cell(route.goal, seat);
  $('map-title').textContent = `${seats[seat]} map · ${route.landmarks[seat]}`;
  $('map-card').dataset.seat = seats[seat].toLowerCase();
  $('grid').replaceChildren(
    ...Array.from({ length: 16 }, (_, i) => {
      const wall = Boolean((route.walls[seat] >> i) & 1),
        home = i === goal,
        here = i === at,
        desc =
          [here ? seats[seat] + ' courier' : '', home ? 'platform' : '', wall ? 'wall' : '']
            .filter(Boolean)
            .join(', ') || 'open street';
      return el(
        'li',
        {
          class: [
            'hh-tile',
            wall ? 'wall' : '',
            home ? 'home' : '',
            here ? 'here' : '',
          ].join(' '),
          'aria-label': address(i) + ': ' + desc,
        },
        el('small', { 'aria-hidden': 'true' }, address(i)),
        el(
          'span',
          { 'aria-hidden': 'true' },
          (here ? (seat ? '◆' : '●') : '') + (home ? '⚑' : wall ? '×' : ''),
        ),
      );
    }),
  );
  $('location').textContent = where(route, pair, seat);
  const won = pair === route.goal;
  $('arrival').hidden = !won;
  for (const b of buttons) b.disabled = won;
  stamps();
}
function choose(next, who = 0, position = next.start) {
  log.clear();
  route = next;
  pair = position;
  seat = who;
  $('line').value = route.key;
  if ($('pace').value !== 'all' && pace(route) !== $('pace').value) $('pace').value = 'all';
  options(
    $('route'),
    menu(route.key, $('pace').value).map((r) => [r.id, `${r.serial} · ${r.label}`]),
  );
  $('route').value = route.id;
  $('story').textContent = route.district.story;
  $('call-sign').textContent = 'Route ' + route.id;
  $('par').textContent = `Shortest: ${route.par} signals`;
  $('line-title').textContent = route.label;
  $('dispatch').textContent = '';
  draw();
}
function move(d) {
  if (pair === route.goal) return;
  const before = pair;
  pair = signal(route, pair, d);
  log.record(before, pair, d);
  draw();
  $('dispatch').textContent =
    pair === route.goal
      ? 'Both platforms reached. You can stamp this arrival or start another route.'
      : pair === before
        ? 'Both couriers stayed put. Try another direction.'
        : `${bearings[d]} sent. ${where(route, pair, seat)}. ${cell(pair, 1 - seat) === cell(route.goal, 1 - seat) ? 'Other courier on platform.' : 'Other courier en route.'}`;
}
$('line').onchange = () => choose(menu($('line').value, $('pace').value)[0]);
$('pace').onchange = () => {
  const available = menu(route.key, $('pace').value);
  if (available.includes(route)) {
    options(
      $('route'),
      available.map((r) => [r.id, `${r.serial} · ${r.label}`]),
    );
    $('route').value = route.id;
  } else choose(available[0]);
};
submit('find-route', () => {
  const next = find($('route-code').value);
  choose(next);
  report('Route opened: ' + next.id);
});
$('route').onchange = () => choose(lookup($('route').value));
command('undo', () => {
  const prev = log.undo();
  if (prev === null) return;
  pair = prev;
  draw();
  $('dispatch').textContent = 'Undid one local signal for both couriers.';
});
command('swap', () => {
  seat = 1 - seat;
  log.clear();
  draw();
  $('dispatch').textContent = `Now reading ${seats[seat]}.`;
});
command('cue', () => {
  const { steps, next } = cue(route, pair);
  if (next === null) {
    $('cue-text').textContent = 'Both platforms reached.';
    return;
  }
  const moved = signal(route, pair, next);
  $('cue-text').textContent =
    `${steps} signals from here. Try ${bearings[next]}. On your map, ${seats[seat]} ${cell(moved, seat) === cell(pair, seat) ? 'waits at the wall or edge' : 'moves to ' + address(cell(moved, seat))}.`;
});
command('reset', () => {
  choose(route, seat);
  report('Both couriers are back at the start on this device.');
});
choose(route);
followPostcards(
  'journey',
  (value) => {
    if (!value) return;
    const turn = openTicket(value);
    choose(turn.route, turn.seat, turn.pair);
    report(`Ticket received. You read ${seats[seat]}.`);
  },
  (e) => report(e.message, true),
);
