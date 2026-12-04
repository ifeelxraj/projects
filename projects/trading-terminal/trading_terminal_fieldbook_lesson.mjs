import { locate } from './public/shared/tapehouse_books.mjs';
import { labels, choices, judge } from './public/shared/tapehouse_answers.mjs';
import { reserveDecision } from '../finance/finance_reserve_lab.mjs';
import { windowDecision } from '../stock-market/stock_market_window.mjs';
import { book, time, bar } from '../stock-market/stock_market_tape.mjs';
import { lotStatement } from '../free-demo-account/demo_account_lot_lab.mjs';
import { trainingCash, trainingInventory } from './trading_terminal_ladder_lab.mjs';
const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});
export const rupees = (p) => inr.format(p / 100);
const table = (headers, rows) => ({ headers, rows }),
  plot = (unit, x, names, lines) => ({ unit, x, names, lines });
export function question(c) {
  const { book: b } = locate(c.id),
    base = { id: c.id, slug: b.slug, topic: b.topic, title: b.title };
  if (b.prefix === 'F') {
    const p = c.plan;
    return {
      ...base,
      headline: `${c.label} · month ${p.oneOffMonth} expense`,
      ask: 'Which spending policy protects the reserve at every month-end and pays the whole goal at the horizon?',
      choices: choices('no-cut', 'cut-needed', 'cap-short'),
      facts: [
        ['Horizon', `${p.months} months`],
        ['Monthly cut cap', rupees(c.cap)],
        ['Protected reserve', rupees(p.reserve)],
        ['End goal above reserve', rupees(p.goal)],
      ],
      data: table(
        ['Assumption', 'Amount'],
        [
          ['Opening balance', rupees(p.opening)],
          ['Monthly income', rupees(p.income)],
          ['Essential spending', rupees(p.essential)],
          ['Flexible spending', rupees(p.flex)],
          [`One-off in month ${p.oneOffMonth}`, rupees(p.oneOff)],
        ],
      ),
      hint: 'For month m, add m × the monthly cut to the baseline balance. The final month must cover reserve + goal.',
      handoff: { path: '/finance/', plan: p, cap: c.cap },
    };
  }
  if (b.prefix === 'M') {
    const w = c.window,
      z = windowDecision(w),
      x = z.bars.map((b) => time(b.t));
    return {
      ...base,
      headline: `${w.symbol} · ${w.scene} · ${time(w.start)} IST`,
      ask: 'What happened to this one-shot closing-price alert in the revealed window?',
      choices: choices('held', 'reversed', 'wick-only', 'untouched'),
      facts: [
        [
          'Condition',
          `${w.direction === 'above' ? 'At or above' : 'At or below'} ${rupees(z.target)}`,
        ],
        ['Armed after', time(w.start) + ' close'],
        ['Last observed', time(z.through) + ' IST'],
      ],
      data: table(
        ['IST', 'Low', 'High', 'Close'],
        z.bars.map((b) => [time(b.t), rupees(b.l), rupees(b.h), rupees(b.c)]),
      ),
      chart: plot(
        'INR',
        x,
        ['Close', 'Threshold'],
        [z.bars.map((b) => b.c), x.map(() => z.target)],
      ),
      hint: 'Use highs/lows to check wicks, but only one-minute closes can trigger. A jump does not skip the intervening prints.',
      handoff: { path: '/stock-market/', symbol: w.symbol },
    };
  }
  if (b.prefix === 'T') {
    const o = c.ticket,
      ls = book(o.symbol, c.scene, c.t)[o.side === 'buy' ? 'asks' : 'bids'];
    return {
      ...base,
      headline: `${o.side.toUpperCase()} ${o.qty} ${o.symbol}`,
      ask: 'Immediately after submission at this snapshot, what state is the ticket in?',
      choices: choices('Filled', 'IOC cancelled', 'Partial', 'Working'),
      facts: [
        ['Order', o.limit === null ? 'Market · IOC' : 'DAY limit ' + rupees(o.limit)],
        ['Time / tape', time(c.t) + ' · ' + c.scene],
        [
          'Starting capacity',
          o.side === 'buy' ? rupees(trainingCash) : trainingInventory + ' free shares',
        ],
        ['Fee', '₹0.10 per filled share'],
      ],
      data: table(
        ['Executable level', 'Price', 'Shares at level'],
        ls.map((l, i) => [i + 1, rupees(l.price), l.qty]),
      ),
      chart: plot(
        'shares',
        ls.map((_, i) => 'L' + (i + 1)),
        ['Cumulative depth', 'Ticket size'],
        [
          ls.map((_, i) => ls.slice(0, i + 1).reduce((a, x) => a + x.qty, 0)),
          ls.map(() => o.qty),
        ],
      ),
      hint: 'Start at level one. Do not cross a limit price. Unfilled market quantity cancels; a DAY limit can rest.',
      handoff: { path: '/trading-terminal/', symbol: o.symbol },
    };
  }
  const l = c.lot,
    z = lotStatement(l);
  return {
    ...base,
    headline: `${l.symbol} · two-lot statement`,
    ask: 'How much P&L has actually been realised after these fills? Enter rupees, including the sign.',
    choices: [],
    facts: [
      ['Closing mark', rupees(z.mark)],
      ['Exit size', l.sell + ' shares'],
      ['Cost method', 'Average cost in integer paise'],
      ['Fee', '₹0.10 per share, both sides'],
    ],
    data: table(
      ['IST', 'Side', 'Shares', 'Fill price', 'Fee'],
      z.fills.map((f) => [time(f.t), f.side, f.qty, rupees(f.price), rupees(f.fee)]),
    ),
    hint: 'Buy fees enter the cost basis. Allocate floor(total cost × sold / held) paise to a partial sale. Subtract that cost and the sell fee from gross proceeds. A price move alone is not realised.',
    handoff: { path: '/free-demo-account/' },
  };
}
export function solution(c) {
  const e = c.expected,
    { book: b } = locate(c.id);
  if (b.prefix === 'F') {
    const z = reserveDecision(c.plan, c.cap);
    return {
      answer: e.state,
      label: labels[e.state],
      steps: [
        `Minimum constant cut: ${rupees(e.minimum)}. Cap: ${rupees(c.cap)}.`,
        e.minimum
          ? `Month ${e.binding} is a binding constraint: one paisa less per month fails.`
          : 'The baseline already satisfies every constraint.',
        `Using ${rupees(e.applied)} per month gives ${rupees(e.end)} at the horizon; worst unmet requirement ${rupees(e.shortfall)}.`,
      ],
      data: table(
        ['Month', 'Tested balance', 'Required floor'],
        z.rows.map((r) => [r.month, rupees(r.balance), rupees(r.required)]),
      ),
      chart: plot(
        'INR',
        z.rows.map((r) => 'M' + r.month),
        ['Tested balance', 'Required'],
        [z.rows.map((r) => r.balance), z.rows.map((r) => r.required)],
      ),
    };
  }
  if (b.prefix === 'M')
    return {
      answer: e.state,
      label: labels[e.state],
      steps: [
        e.wick === null
          ? 'No qualifying intrabar touch.'
          : `First qualifying high/low: ${time(e.wick)} IST.`,
        e.first === null
          ? 'No one-minute close fired the alert.'
          : `First qualifying close: ${time(e.first)} at ${rupees(e.price)}.`,
        `The last observed close at ${time(e.through)} is ${rupees(e.end)} vs a target of ${rupees(e.target)}.`,
      ],
    };
  if (b.prefix === 'T')
    return {
      answer: e.state,
      label: labels[e.state],
      steps: [
        `${e.filled} shares execute across ${e.levels} price level(s), gross ${rupees(e.gross)}.`,
        `${e.remaining} unfilled; the remaining cash reservation is ${rupees(e.locked)}, and the share reservation is ${e.sharesHeld}.`,
        `Fees: ${rupees(e.fees)}. Cash after fills (including reserved cash): ${rupees(e.cash)}.`,
      ],
    };
  const z = lotStatement(c.lot),
    buys = z.fills
      .filter((f) => f.side === 'buy')
      .reduce((n, f) => n + f.qty * f.price + f.fee, 0),
    sold = z.fills
      .filter((f) => f.side === 'sell')
      .reduce((n, f) => n + f.qty * f.price - f.fee, 0),
    released = buys - e.basis;
  return {
    answer: e.realised,
    label: rupees(e.realised),
    steps: [
      `Purchase cost including fees: ${rupees(buys)}. Carry forward ${rupees(e.basis)} for ${e.remaining} shares.`,
      `Net sale proceeds ${rupees(sold)} − released cost ${rupees(released)} = ${rupees(e.realised)} realised.`,
      `Unrealised ${rupees(e.unrealised)} is separate. End equity ${rupees(e.equity)} = cash plus remaining shares at ${rupees(e.mark)}.`,
    ],
  };
}
export function grade(c, answer) {
  const q = question(c),
    s = solution(c);
  return { id: c.id, correct: judge(q, s, answer), solution: s };
}
