import { letter } from './open_when_letters.mjs';
import { encodeCard, decodeCard } from '../shared/between_us_exchange.mjs';

export function pack(e) {
  const { title, body, signature, occasion, after } = letter(e);
  return encodeCard({ v: 1, type: 'love-letter', title, body, signature, occasion, after });
}
export function unpack(token, id) {
  const c = decodeCard(token);
  if (c?.type !== 'love-letter' || c.v !== 1) throw new Error('Not an Open When envelope.');
  return letter({
    id,
    title: c.title,
    body: c.body,
    signature: c.signature,
    occasion: c.occasion,
    after: c.after,
    box: 'received',
  });
}
