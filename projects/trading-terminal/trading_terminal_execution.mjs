import { instrument, bar, book } from '../stock-market/stock_market_tape.mjs';
import { FEE } from './trading_terminal_exchange.mjs';
import { shortfall } from '../free-demo-account/demo_account_shortfall.mjs';
export const executionHorizon = 12;
export const executionSessions = Object.freeze({
  open: { label: 'Opening rotation', scene: 'rotation', start: 0 },
  range: { label: 'Early range', scene: 'range', start: 62 },
  desk: { label: 'Desk arrival', scene: 'rotation', start: 94 },
  turn: { label: 'Recovery watch', scene: 'rebound', start: 133 },
  close: { label: 'Closing stretch', scene: 'rebound', start: 361 },
});
// Front-load odd shares. Never retry missed liquidity and never send two children at one minute.
export function clipPlan(qty, n) {
  if (
    !Number.isInteger(qty) ||
    qty < 1 ||
    qty > 2400 ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > 6
  )
    throw RangeError('Use 1–2400 whole shares and no more than six clips.');
  return Array.from({ length: n }, (_, j) => ({
    offset: n === 1 ? 0 : Math.floor((j * executionHorizon) / (n - 1)),
    qty: Math.floor(qty / n) + Number(j < qty % n),
  })).filter((c) => c.qty);
}
function replay(i, session, plans) {
  const { symbol, side, qty: target } = i,
    { start, scene } = session,
    arrival = bar(symbol, scene, start).c,
    fills = [],
    trace = [],
    byOffset = new Map(plans.map((v) => [v.offset, v.qty]));
  for (let k = 0; k <= executionHorizon; k++) {
    const t = start + k,
      close = bar(symbol, scene, t).c,
      sent = byOffset.get(k) ?? 0;
    let remain = sent;
    if (sent) {
      const ladder = book(symbol, scene, t);
      for (const level of side === 'buy' ? ladder.asks : ladder.bids) {
        const q = Math.min(remain, level.qty);
        if (q) {
          fills.push({ t, qty: q, price: level.price, close, fee: q * FEE });
          remain -= q;
        }
        if (!remain) break;
      }
    }
    const mark = shortfall({ side, target, arrival, mark: close, fills });
    trace.push({ t, close, sent, taken: sent - remain, ...mark });
  }
  return { trace, fills, final: trace.at(-1) };
}
export function runExecution(i) {
  if (
    !i ||
    !Object.hasOwn(executionSessions, i.session) ||
    !['buy', 'sell'].includes(i.side) ||
    !Number.isInteger(i.clips) ||
    i.clips < 2 ||
    i.clips > 6
  )
    throw RangeError('Choose a valid session, side and two to six comparison clips.');
  instrument(i.symbol);
  const session = executionSessions[i.session],
    block = replay(i, session, clipPlan(i.qty, 1)),
    paced = replay(i, session, clipPlan(i.qty, i.clips)),
    a = block.final,
    b = paced.final;
  return {
    block,
    paced,
    session,
    scores: {
      block: a.total,
      paced: b.total,
      blockFilled: a.filled,
      pacedFilled: b.filled,
      blockOpportunity: a.opportunity,
      pacedOpportunity: b.opportunity,
      terminal: a.close,
    },
  };
}
