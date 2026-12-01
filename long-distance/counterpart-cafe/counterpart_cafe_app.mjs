import { tickets } from './counterpart_cafe_tickets.mjs';
import { venues } from './counterpart_cafe_menus.mjs';
import {
  lookup,
  readSlip,
  forPartner,
  possibles,
  courses,
  score,
  label,
  other,
} from './counterpart_cafe_orders.mjs';
import { $, command, options, report, submit } from '../shared/between_us_forms.mjs';
import { el } from '../shared/between_us_dom.mjs';
import { copyCard, fieldCode, fieldLink } from '../shared/between_us_fieldnotes.mjs';
let desk = lookup(tickets[0].id);
const clear = copyCard(
  $('copy'),
  $('fallback'),
  () => fieldLink(location.href, 'counterpart-cafe', 'slip', forPartner(desk)),
  report,
);
options(
  $('cafe'),
  Object.entries(venues).map(([id, v]) => [id, v.name]),
);
const selects = courses.map((course, i) => {
  const select = el('select', { id: 'pick-' + i, required: true });
  $('courses').append(el('label', {}, course, select));
  return select;
});
function render() {
  clear();
  const { ticket, venue, role, column } = desk;
  $('cafe').value = ticket.venue;
  options(
    $('ticket'),
    tickets.filter((t) => t.venue === ticket.venue).map((t) => [t.id, t.shift]),
  );
  $('ticket').value = ticket.id;
  $('story').textContent = venue.story;
  $('shift').textContent = `${venue.name} · ${ticket.shift}`;
  $('slip-title').textContent = role === 'counter' ? 'Counter slip' : 'Kitchen slip';
  $('clue').replaceChildren(
    'Choose one from each column. Their ',
    el('strong', {}, `${role} stamps must total ${ticket.seals[column - 1]}`),
    '. The other desk has a different target.',
  );
  $('menu').replaceChildren(
    ...venue.menu.map((group, i) =>
      el(
        'section',
        { class: 'cafe-course' },
        el('h3', {}, courses[i]),
        el(
          'ul',
          {},
          ...group.map((item) =>
            el(
              'li',
              {},
              el('span', {}, item[0]),
              el('b', { 'aria-label': `${item[column]} stamps` }, String(item[column])),
            ),
          ),
        ),
      ),
    ),
  );
  for (const [i, sel] of selects.entries())
    options(sel, [['', 'Choose one…'], ...venue.menu[i].map((item, j) => [j, item[0]])]);
  const candidates = possibles(desk);
  $('possibles-title').textContent = `Pencil in my ${candidates.length} possible orders`;
  $('possibles-title').parentElement.open = false;
  $('possibles').replaceChildren(
    ...candidates.map((c) => el('li', {}, label(venue.menu, c))),
  );
  $('score').textContent = '';
}
$('cafe').onchange = () => {
  desk = lookup(tickets.find((t) => t.venue === $('cafe').value).id, desk.role);
  render();
};
$('ticket').onchange = () => {
  desk = lookup($('ticket').value, desk.role);
  render();
};
command('swap', () => {
  desk = lookup(desk.ticket.id, other(desk.role));
  render();
  report('Desk changed on this screen only.');
});
submit('order', () => {
  const picks = selects.map((s) => (s.value === '' ? -1 : Number(s.value)));
  const result = score(desk, picks);
  $('score').textContent =
    result === 'served'
      ? `Order up! ${label(desk.venue.menu, picks)} fits both slips.`
      : result === 'ask'
        ? 'Your slip fits, but the other one does not. Ask your partner to compare possibilities.'
        : 'Recount the stamps on your own slip first.';
});
$('order').onchange = () => {
  $('score').textContent = '';
};
function receive() {
  try {
    const code = fieldCode(location.hash, 'slip');
    desk = code ? readSlip(code) : lookup(tickets[0].id);
    render();
    if (code) report(`You are working the ${desk.role} desk.`);
  } catch (e) {
    desk = lookup(tickets[0].id);
    render();
    report(e.message, true);
  }
}
window.addEventListener('hashchange', receive);
receive();
