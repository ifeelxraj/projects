import { plan } from './date_night_plans.mjs';
import { encodeCard, decodeCard } from '../shared/between_us_exchange.mjs';

export function pack(p) {
  const { title, start, minutes, home, away } = plan(p);
  return encodeCard({ v: 1, type: 'date-night', title, start, minutes, home, away });
}
export function unpack(token, id) {
  const d = decodeCard(token);
  if (d?.v !== 1 || d.type !== 'date-night')
    throw new Error('Not a date-night invitation.');
  return plan({
    id,
    title: d.title,
    start: d.start,
    minutes: d.minutes,
    home: d.away,
    away: d.home,
  });
}
