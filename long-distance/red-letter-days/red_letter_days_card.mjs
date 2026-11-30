import { event } from './red_letter_days_model.mjs';
import { encodeCard, decodeCard } from '../shared/between_us_exchange.mjs';

export function packMilestone(e) {
  const { title, date, kind, repeat, leap } = event(e);
  return encodeCard({ v: 1, type: 'milestone', title, date, kind, repeat, leap });
}
export function openMilestone(token, id) {
  const c = decodeCard(token);
  if (c?.v !== 1 || c.type !== 'milestone')
    throw new Error('This is not a milestone invitation.');
  return event({
    id,
    title: c.title,
    date: c.date,
    kind: c.kind,
    repeat: c.repeat,
    leap: c.leap,
    note: '',
  });
}
