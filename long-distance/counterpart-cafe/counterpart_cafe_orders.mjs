import { tickets } from './counterpart_cafe_tickets.mjs';
import { venues } from './counterpart_cafe_menus.mjs';
const byId = new Map(tickets.map((t) => [t.id, t]));
export const courses = ['Cup', 'Plate', 'Finish'];
export const other = (role) => (role === 'counter' ? 'kitchen' : 'counter');
export function lookup(id, role = 'counter') {
  const ticket = byId.get(id);
  if (!ticket || !['counter', 'kitchen'].includes(role))
    throw Error('That service slip is not on this menu.');
  return { ticket, venue: venues[ticket.venue], role, column: role === 'counter' ? 1 : 2 };
}
export function readSlip(code) {
  const m = /^c1\.([a-z-]+)\.(counter|kitchen)$/.exec(code);
  if (!m || m[0] !== code) throw Error('Not a café service slip.');
  return lookup(m[1], m[2]);
}
export const forPartner = (desk) => ['c1', desk.ticket.id, other(desk.role)].join('.');
export function totals(menu, picks) {
  if (
    !Array.isArray(picks) ||
    picks.length !== 3 ||
    picks.some((x, i) => !Number.isInteger(x) || !menu[i]?.[x])
  )
    throw Error('Choose one cup, one plate and one finish.');
  return [1, 2].map((col) => picks.reduce((n, x, i) => n + menu[i][x][col], 0));
}
export function possibles(desk) {
  const {
      venue: { menu },
      column,
      ticket,
    } = desk,
    matches = [];
  for (const [a] of menu[0].entries())
    for (const [b] of menu[1].entries())
      for (const [c] of menu[2].entries()) {
        const picks = [a, b, c];
        if (totals(menu, picks)[column - 1] === ticket.seals[column - 1])
          matches.push(picks);
      }
  return matches;
}
export function score(desk, picks) {
  const actual = totals(desk.venue.menu, picks),
    matches = actual.map((v, i) => v === desk.ticket.seals[i]);
  return matches.every(Boolean) ? 'served' : matches[desk.column - 1] ? 'ask' : 'recount';
}
export const label = (menu, picks) => picks.map((x, i) => menu[i][x][0]).join(' + ');
