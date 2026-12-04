export const PER_BOOK = 6240,
  PER_SHARD = 80;
export const BOOKS = Object.freeze(
  [
    [
      'finance',
      'F',
      'finance_reserve',
      'Reserve rescue',
      'Cash flow',
      'Find the smallest cut that protects the reserve every month and covers the goal at the end.',
    ],
    [
      'stock-market',
      'M',
      'stock_market_window',
      'Close or wick?',
      'Market tape',
      'Distinguish a true closing-price alert from an intraminute touch or a late reversal.',
    ],
    [
      'trading-terminal',
      'T',
      'trading_terminal_ladder',
      'Walk the ladder',
      'Execution',
      'Work a market or DAY limit ticket against five finite price levels.',
    ],
    [
      'free-demo-account',
      'A',
      'demo_account_lots',
      'What did I realise?',
      'Cost basis',
      'Reconcile two purchases, a sale and the position left on the books.',
    ],
  ].map(([slug, prefix, stem, title, topic, description]) =>
    Object.freeze({ slug, prefix, stem, title, topic, description }),
  ),
);
export function bookFor(slug) {
  const b = BOOKS.find((x) => x.slug === slug);
  if (!b) throw RangeError('Unknown practice book.');
  return b;
}
export function codeAt(b, n) {
  if (!Number.isInteger(n) || n < 1 || n > PER_BOOK)
    throw RangeError('Case number outside the book.');
  return b.prefix + '-' + String(n).padStart(4, '0');
}
export function locate(id) {
  if (typeof id !== 'string' || !/^([FMTA])-\d{4}$/.test(id))
    throw RangeError('Use a case ID such as F-0001.');
  const b = BOOKS.find((b) => b.prefix === id[0]),
    n = Number(id.slice(2));
  codeAt(b, n);
  const index = n - 1,
    chunk = Math.floor(index / PER_SHARD);
  return {
    book: b,
    n,
    line: index % PER_SHARD,
    path: `projects/${b.slug}/practice/${b.stem}_${String(chunk + 1).padStart(3, '0')}.jsonl`,
  };
}
