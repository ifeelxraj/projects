import { aggregate } from '/stock-market/stock_market_candles.mjs';
import {
  $,
  Workspace,
  money,
  num,
  pct,
  tone,
  spark,
  clock,
  esc,
} from '/shared/tapehouse_shell.mjs';
import { candles } from './terminal_chart.mjs';
const w = new Workspace('terminal');
let side = 'buy',
  frame = 1,
  vwap = true,
  tab = 'orders',
  previous = '',
  pending = null;
const table = (cols, rows) =>
  `<table><thead><tr>${cols.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const stat = (title, value, note, extra = '') =>
  `<div class="stat"><span class="eyebrow">${title}</span><strong>${value}</strong><small>${note}</small>${extra}</div>`;
function drawing() {
  const s = w.state;
  if (!s) return;
  $('bar-data').innerHTML = table(
    ['IST', 'Open', 'High', 'Low', 'Close', 'Vol'],
    aggregate(s.bars, frame)
      .slice(-5)
      .reverse()
      .map((b) => [clock(b.t), ...['o', 'h', 'l', 'c'].map((k) => money(b[k])), num(b.v)]),
  );
  candles(
    $('chart'),
    $('ohlc'),
    s.bars,
    s.account?.fills.filter((f) => f.symbol === s.symbol) ?? [],
    { frame, showVWAP: vwap },
  );
}
function activity() {
  const s = w.state;
  if (!s) return;
  for (const b of $('tabs').querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.dataset.tab === tab));
  const a = s.account,
    data = a ? (tab === 'positions' ? a.holdings : a[tab]) : [];
  if (!data.length) {
    $('blotter').innerHTML =
      `<div class="empty"><strong>${tab === 'orders' ? 'No orders on the blotter' : tab === 'positions' ? 'No open positions' : 'No executions yet'}</strong>${!a ? 'Create a free paper account to trade this tape.' : tab === 'orders' ? 'Review an order ticket to place your first simulated trade.' : tab === 'positions' ? 'Filled buys appear here with cost basis and mark-to-market P&L.' : 'Only executed shares appear here; a resting order is not a fill.'}</div>`;
    return;
  }
  if (tab === 'orders')
    $('blotter').innerHTML = table(
      ['ID / IST', 'Instrument', 'Side', 'Type', 'Filled / Qty', 'Price', 'State', ''],
      data
        .slice()
        .reverse()
        .map((o) => {
          const open = ['Working', 'Partial'].includes(o.status);
          return [
            `#${o.id} · ${clock(o.t)}`,
            o.symbol,
            o.side.toUpperCase(),
            o.kind,
            o.qty - o.remaining + ' / ' + o.qty,
            o.limit === null ? 'MKT' : money(o.limit),
            `<span class="badge-order ${open ? 'open' : ''}">${o.status}</span>`,
            open
              ? `<button data-cancel="${o.id}" aria-label="Cancel order ${o.id}">Cancel</button>`
              : '—',
          ];
        }),
    );
  else if (tab === 'positions')
    $('blotter').innerHTML = table(
      ['Instrument', 'Shares', 'Available', 'Avg. cost', 'Mark', 'Unrealised'],
      data.map((p) => [
        p.symbol,
        p.qty,
        p.free,
        money(p.average),
        money(p.mark),
        `<span class="${tone(p.unrealised)}">${money(p.unrealised)}</span>`,
      ]),
    );
  else
    $('blotter').innerHTML = table(
      ['IST', 'Instrument', 'Side', 'Shares', 'Fill price', 'Fee', 'Realised'],
      data
        .slice()
        .reverse()
        .map((f) => [
          clock(f.t),
          f.symbol,
          f.side.toUpperCase(),
          f.qty,
          money(f.price),
          money(f.fee),
          money(f.realised),
        ]),
    );
}
function draft() {
  const raw = $('qty').value,
    qty = Number(raw),
    kind = $('kind').value,
    v = $('limit').value;
  if (!/^\d{1,5}$/.test(raw) || qty < 1 || qty > 10000)
    throw Error('Enter 1–10,000 whole shares.');
  let limit = null;
  if (kind === 'limit') {
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) throw Error('Enter a limit in rupees and paise.');
    limit = Math.round(Number(v) * 100);
    if (limit <= 0 || limit > 100000000 || limit % 5)
      throw Error('Choose a positive price in ₹0.05 ticks (max ₹10,00,000).');
  }
  return { symbol: w.symbol, side, kind, qty, limit };
}
function estimate(o) {
  const s = w.state;
  if (o.kind === 'limit')
    return { shares: o.qty, gross: o.qty * o.limit, fee: s.fee * o.qty };
  let left = o.qty,
    gross = 0;
  for (const l of o.side === 'buy' ? s.book.asks : s.book.bids) {
    const n = Math.min(left, l.qty);
    gross += l.price * n;
    left -= n;
  }
  return { shares: o.qty - left, gross, fee: s.fee * (o.qty - left) };
}
function ticket() {
  const s = w.state;
  if (!s) return;
  const limit = $('kind').value === 'limit';
  $('limit-wrap').hidden = !limit;
  $('buy').setAttribute('aria-pressed', String(side === 'buy'));
  $('sell').setAttribute('aria-pressed', String(side === 'sell'));
  $('review').textContent =
    s.t === s.last
      ? 'Session closed'
      : !s.desk
        ? 'Open free demo account'
        : `Review ${side} order →`;
  $('review').disabled = s.t === s.last;
  $('est-label').textContent = limit ? 'Value at limit' : 'Executable value';
  $('free').textContent = s.account ? money(s.account.free) : 'Not funded';
  try {
    const o = draft(),
      e = estimate(o);
    $('estimate').textContent = money(e.gross);
    $('fee').textContent = money(e.fee);
    $('ticket-note').textContent = !s.desk
      ? 'Start with ₹10,00,000 in virtual cash.'
      : o.kind === 'market' && e.shares < o.qty
        ? `${e.shares} executable now; remainder will cancel.`
        : 'Simulated fills · no real orders.';
  } catch (e) {
    $('estimate').textContent = $('fee').textContent = '—';
    $('ticket-note').textContent = e.message;
  }
}
function render(s) {
  const a = s.account,
    inst = s.rows.find((r) => r.symbol === s.symbol),
    rising = s.rows.filter((r) => r.bps > 0).length,
    base = s.basket.at(-1);
  $('metrics').innerHTML =
    stat(
      'Paper 8 index',
      ((10000 + base) / 100).toFixed(2),
      `${pct(base)} vs reference`,
      `<span class="inline-spark ${tone(base)}">${spark(s.basket)}</span>`,
    ) +
    stat(
      'Market breadth',
      `${rising} <small class="inline">/ ${s.rows.length} advancing</small>`,
      s.scenarios[s.scene],
    ) +
    stat(
      a ? 'Account equity' : 'Demo opening capital',
      money(a ? a.equity : s.capital, true),
      a ? 'Cash + marked holdings' : 'Available with a free desk',
    ) +
    stat(
      a ? 'Net paper P&L' : 'Execution mode',
      a
        ? `<span class="${tone(a.equity - s.capital)}">${money(a.equity - s.capital)}</span>`
        : 'Cash only',
      a ? 'After simulated fees' : 'Market & DAY limit orders',
    );
  $('sector').textContent = `${inst.sector} / INR equity`;
  $('symbol').textContent = s.symbol;
  $('company').textContent = inst.name;
  $('price').textContent = money(inst.price);
  $('move').textContent = pct(inst.bps) + ' vs reference';
  $('move').className = tone(inst.bps);
  $('range').textContent = `H ${money(inst.high)}  ·  L ${money(inst.low)}`;
  $('instruments').innerHTML = s.rows
    .map(
      (r) =>
        `<button class="inst" data-symbol="${r.symbol}" aria-pressed="${r.symbol === s.symbol}"><span class="sym">${r.symbol}<small>${r.sector}</small></span><span class="spark ${tone(r.bps)}">${spark(r.spark)}</span><span class="num ${tone(r.bps)}">${pct(r.bps)}</span></button>`,
    )
    .join('');
  $('bulletin').innerHTML =
    `<strong>${s.news[0].title}</strong><small>${s.news[0].time} IST · ${s.news[0].sector}</small>`;
  const max = Math.max(...s.book.asks.concat(s.book.bids).map((l) => l.qty), 1);
  $('depth').innerHTML =
    `<div class="depth-grid"><span class="tiny dim">Bid / size</span><span class="tiny dim">Ask / size</span>${s.book.bids.map((b, i) => [b, s.book.asks[i]].map((l, j) => `<div class="lvl ${j ? 'ask' : 'bid'}" style="--w:${(l.qty / max) * 100}%"><span>${(l.price / 100).toFixed(2)}</span><small>${l.qty}</small></div>`).join('')).join('')}</div>`;
  $('orders-count').textContent = a?.orders.length ?? 0;
  $('positions-count').textContent = a?.holdings.length ?? 0;
  $('fills-count').textContent = a?.fills.length ?? 0;
  if (previous !== s.symbol) {
    $('limit').value = (inst.price / 100).toFixed(2);
    previous = s.symbol;
  }
  drawing();
  ticket();
  activity();
}
$('instruments').onclick = (e) => {
  const el = e.target.closest('[data-symbol]');
  if (el) w.select(el.dataset.symbol);
};
$('tabs').onclick = (e) => {
  const el = e.target.closest('[data-tab]');
  if (el) {
    tab = el.dataset.tab;
    activity();
  }
};
$('blotter').onclick = async (e) => {
  const b = e.target.closest('[data-cancel]');
  if (b && (await w.command({ type: 'cancel', id: Number(b.dataset.cancel) })))
    w.note('Order cancelled; remaining reservation released.');
};
$('frames').onclick = (e) => {
  const b = e.target.closest('[data-frame]');
  if (b) {
    frame = Number(b.dataset.frame);
    for (const t of $('frames').children) t.setAttribute('aria-pressed', String(t === b));
    drawing();
  }
};
$('vwap').onclick = () => {
  vwap = !vwap;
  $('vwap').setAttribute('aria-pressed', String(vwap));
  drawing();
};
for (const k of ['buy', 'sell'])
  $(k).onclick = () => {
    side = k;
    ticket();
  };
for (const id of ['qty', 'kind', 'limit']) $(id).oninput = ticket;
for (const b of document.querySelectorAll('[data-qty]'))
  b.onclick = () => {
    $('qty').value = b.dataset.qty;
    ticket();
  };
$('review').onclick = () => {
  w.pause();
  const s = w.state;
  if (!s) return;
  if (!s.desk) {
    w.auth();
    return;
  }
  try {
    const o = draft(),
      e = estimate(o);
    if (!e.shares) throw Error('No available depth. Step the tape.');
    if (o.side === 'buy' && e.gross + e.fee > s.account.free)
      throw Error('Insufficient available paper cash including fees.');
    if (
      o.side === 'sell' &&
      (s.account.holdings.find((p) => p.symbol === o.symbol)?.free ?? 0) < o.qty
    )
      throw Error('Not enough unreserved shares.');
    pending = { o, v: s.desk.version };
    $('confirm-name').textContent =
      `${o.side === 'buy' ? 'Buy' : 'Sell'} ${num(o.qty)} ${o.symbol}`;
    $('confirm-detail').innerHTML =
      `<dl class="review-list"><dt>Order</dt><dd>${o.kind === 'market' ? 'Market · IOC' : 'Limit · DAY'}</dd><dt>${o.kind === 'market' ? 'Executable shares' : 'Limit price'}</dt><dd>${o.kind === 'market' ? e.shares : money(o.limit)}</dd><dt>${o.kind === 'market' ? 'Gross value' : 'Value at limit'}</dt><dd>${money(e.gross)}</dd><dt>Paper fee at this size</dt><dd>${money(e.fee)}</dd></dl><p class="small">${o.kind === 'market' ? 'Any unfilled market remainder cancels.' : 'Unfilled shares rest until cancelled or the closing print.'} Review based on the ${s.clock} replay quote.</p>`;
    $('confirm').showModal();
  } catch (e) {
    w.note(e.message, true);
  }
};
$('confirm-close').onclick = () => $('confirm').close();
$('confirm').addEventListener('close', () => (pending = null));
$('place').onclick = async () => {
  if (!pending) return;
  const { o, v } = pending;
  $('place').disabled = true;
  try {
    tab = 'orders';
    const ok = await w.command({ type: 'order', order: o }, v);
    $('confirm').close();
    if (ok) {
      const r = w.state.account.orders.at(-1);
      w.note(
        `Order #${r.id}: ${r.status} · ${r.qty - r.remaining}/${r.qty} shares executed.`,
      );
    }
  } finally {
    $('place').disabled = false;
  }
};
w.controls();
w.on(render);
await w.refresh();
