import { bounded } from '../shared/between_us_dom.mjs';
import { identity, records, choice } from '../shared/between_us_records.mjs';
import { dayNumber } from '../shared/between_us_dates.mjs';

export const occasions = [
  'you miss me',
  'you need a smile',
  'we celebrate',
  'it is a quiet night',
  'just because',
];
export function letter(v) {
  const title = bounded(v.title, 72, 'Envelope title'),
    body = bounded(v.body, 1400, 'Letter');
  if (!title || !body) throw new Error('An envelope needs both a title and a letter.');
  const after = v.after ?? '';
  if (after !== '') dayNumber(after);
  const opened = v.opened ?? '';
  if (opened !== '') dayNumber(opened);
  return {
    id: identity(v.id),
    opened,
    box: choice(v.box ?? 'written', ['written', 'received'], 'letter box'),
    after,
    title,
    body,
    occasion: choice(v.occasion ?? 'just because', occasions, 'occasion'),
    signature: bounded(v.signature ?? '', 48, 'Sign-off'),
  };
}
export const letters = (list) => records(list, letter, 200);
export function save(rows, v) {
  const item = letter(v);
  return letters([...rows.filter((x) => x.id !== item.id), item]);
}

export function eligible(e, today) {
  dayNumber(today);
  return !e.after || e.after <= today;
}

export function unseal(rows, id, today) {
  const e = rows.find((v) => v.id === id);
  if (!e) throw new Error('Envelope not found.');
  if (!eligible(e, today)) throw new Error('This letter is waiting for its date.');
  return e.opened ? rows : save(rows, { ...e, opened: today });
}

export function mailbox(
  rows,
  { box = '', occasion = '', onlyReady = false, today, query = '' } = {},
) {
  const q = query.trim().toLocaleLowerCase();
  return rows
    .filter(
      (e) =>
        (!box || e.box === box) &&
        (!occasion || e.occasion === occasion) &&
        (!onlyReady || eligible(e, today)) &&
        [e.title, e.signature].join(' ').toLocaleLowerCase().includes(q),
    )
    .slice()
    .reverse();
}
