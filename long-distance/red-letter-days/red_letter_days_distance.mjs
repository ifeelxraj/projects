import { dayNumber, daysApart } from '../shared/between_us_dates.mjs';

export function since(date, today) {
  dayNumber(date);
  const d = daysApart(date, today);
  if (d < 0) return `${-d} days until your story starts`;
  if (d === 0) return 'Day one of this memory';
  return `${d} ${d === 1 ? 'day' : 'days'} since the original date`;
}
