import { clock, money, num } from '/shared/tapehouse_shell.mjs';
export function buckets(raw, step) {
  let pv = 0,
    v = 0,
    result = [];
  for (const b of raw) {
    pv += (b.h + b.l + b.c) * b.v;
    v += b.v;
    const id = Math.floor(b.t / step),
      prev = result.at(-1);
    if (prev?.id === id) {
      prev.end = b.t;
      prev.h = Math.max(prev.h, b.h);
      prev.l = Math.min(prev.l, b.l);
      prev.c = b.c;
      prev.v += b.v;
      prev.avg = Math.round(pv / (3 * v));
    } else result.push({ ...b, end: b.t, id, avg: Math.round(pv / (3 * v)) });
  }
  return result;
}
export function candles(node, readout, raw, fills, { frame, showVWAP }) {
  const bars = buckets(raw, frame).slice(-74),
    W = 780,
    H = 302,
    x0 = 10,
    x1 = 686,
    y0 = 14,
    y1 = 216,
    v0 = 232,
    v1 = 272;
  const min = Math.min(...bars.map((b) => Math.min(b.l, showVWAP ? b.avg : b.l))),
    max = Math.max(...bars.map((b) => Math.max(b.h, showVWAP ? b.avg : b.h))),
    pad = Math.max(10, (max - min) * 0.1),
    hi = max + pad,
    lo = min - pad;
  const y = (p) => y0 + ((hi - p) / (hi - lo)) * (y1 - y0),
    dx = (x1 - x0) / bars.length,
    x = (i) => x0 + dx * (i + 0.5),
    vol = Math.max(...bars.map((b) => b.v));
  const price = (p) =>
    (p / 100).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  let svg = '';
  for (let i = 0; i < 5; i++) {
    const cy = y0 + ((y1 - y0) * i) / 4;
    svg += `<path class="gridline" d="M${x0} ${cy}H${x1}"/><text class="axis" x="${x1 + 8}" y="${cy + 4}">${price(hi - ((hi - lo) * i) / 4)}</text>`;
  }
  const labelCount = Math.min(6, bars.length);
  for (let n = 0; n < labelCount; n++) {
    const i = Math.round(((bars.length - 1) * n) / Math.max(1, labelCount - 1));
    svg += `<path class="gridline v" d="M${x(i)} ${y0}V${v1}"/><text class="axis" x="${x(i)}" y="291" text-anchor="${n === 0 ? 'start' : n === labelCount - 1 ? 'end' : 'middle'}">${clock(bars[i].t)}</text>`;
  }
  for (const [i, b] of bars.entries()) {
    const u = b.c >= b.o ? 'bull' : 'bear',
      w = Math.min(15, Math.max(2, dx * 0.62)),
      vh = ((v1 - v0) * b.v) / vol;
    svg += `<g class="${u}"><line x1="${x(i)}" x2="${x(i)}" y1="${y(b.h)}" y2="${y(b.l)}"/><rect x="${x(i) - w / 2}" y="${Math.min(y(b.o), y(b.c))}" width="${w}" height="${Math.max(1.4, Math.abs(y(b.c) - y(b.o)))}"/><rect class="vol-bar" x="${x(i) - w / 2}" y="${v1 - vh}" width="${w}" height="${vh}"/></g>`;
    const marks = fills.filter((f) => f.t >= b.t && f.t <= b.end);
    if (marks.length) {
      const m = marks.at(-1),
        buy = m.side === 'buy',
        cy = buy ? y(b.l) + 5 : y(b.h) - 5;
      svg += `<path class="fill-marker" fill="${buy ? '#d0f282' : '#ffbf94'}" d="M${x(i)} ${cy}l-3.5 ${buy ? 6 : -6}h7z"><title>${marks.length} fill(s) in this candle</title></path>`;
    }
  }
  if (showVWAP)
    svg += `<path class="vwap-line" d="${bars.map((b, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(b.avg)).join(' ')}"/>`;
  const last = bars.at(-1),
    cy = y(last.c);
  svg += `<path class="last-line" d="M${x0} ${cy}H${x1}"/><rect class="price-tag" x="${x1}" y="${cy - 9}" width="84" height="18" rx="2"/><text class="price-label" x="${x1 + 42}" y="${cy + 4}" text-anchor="middle">${price(last.c)}</text><line id="hair" class="crosshair" x1="0" x2="0" y1="${y0}" y2="${v1}" visibility="hidden"/>`;
  node.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${bars.length} revealed ${frame}-minute candlesticks and volume">${svg}</svg>`;
  let cursor = bars.length - 1;
  function show(i, active) {
    cursor = Math.max(0, Math.min(i, bars.length - 1));
    const b = bars[cursor],
      h = node.querySelector('#hair');
    h.setAttribute('visibility', active ? 'visible' : 'hidden');
    h.setAttribute('x1', x(cursor));
    h.setAttribute('x2', x(cursor));
    readout.innerHTML = `<b>${clock(b.t)}</b> <span>O <b>${price(b.o)}</b></span><span>H <b>${price(b.h)}</b></span><span>L <b>${price(b.l)}</b></span><span>C <b>${price(b.c)}</b></span><span>VOL <b>${num(b.v)}</b></span>`;
  }
  node.onpointermove = (e) => {
    const r = node.getBoundingClientRect();
    show(Math.floor((((e.clientX - r.left) * W) / r.width - x0) / dx), true);
  };
  node.onpointerleave = () => show(bars.length - 1, false);
  node.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      show(
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? bars.length - 1
            : cursor + (e.key === 'ArrowLeft' ? -1 : 1),
        true,
      );
    }
  };
  show(cursor, false);
}
