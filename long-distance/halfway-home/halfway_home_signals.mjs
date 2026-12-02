// Four columns, read row by row. Low nibble = Amber; high nibble = Indigo.
export const bearings = ['North', 'East', 'South', 'West'],
  seats = ['Indigo', 'Amber'];
export const cell = (pair, seat) => (seat === 0 ? pair >> 4 : pair & 15);
export const address = (i) => 'ABCD'[i % 4] + (1 + (i >> 2));
export function advance(walls, at, d) {
  const col = at % 4,
    row = at >> 2,
    c = col + [0, 1, 0, -1][d],
    r = row + [-1, 0, 1, 0][d];
  if (c < 0 || c > 3 || r < 0 || r > 3) return at;
  const next = r * 4 + c;
  return (walls >> next) & 1 ? at : next;
}
export function signal(route, pair, d) {
  if (!Number.isInteger(d) || d < 0 || d > 3) throw Error('Choose a compass direction.');
  return (
    (advance(route.walls[0], cell(pair, 0), d) << 4) |
    advance(route.walls[1], cell(pair, 1), d)
  );
}
export function where(route, pair, seat) {
  const at = cell(pair, seat),
    end = cell(route.goal, seat);
  return `${seats[seat]} at ${address(at)} · ${at === end ? 'on the platform' : 'platform ' + address(end)}`;
}
