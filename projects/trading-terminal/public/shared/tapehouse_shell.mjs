export const $ = (id) => document.getElementById(id);
export const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const currency = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
  integer = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export const money = (p, short = false) =>
  short ? '₹' + integer.format(p / 100) : currency.format(p / 100);
export const num = (n) => integer.format(n);
export const pct = (b) => (b >= 0 ? '+' : '') + (b / 100).toFixed(2) + '%';
export const tone = (n) => (n < 0 ? 'down' : n > 0 ? 'up' : 'flat');
export const clock = (t) =>
  `${String(Math.floor((555 + t) / 60)).padStart(2, '0')}:${String((555 + t) % 60).padStart(2, '0')}`;
export function exportFile(name, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
const icon = {
  terminal: 'M3 17h3V9h3v8h3V4h3v13h3v-6h3',
  market: 'M3 17l5-6 4 3 8-9m-5 0h5v5',
  finance: 'M3 18h18M5 15v-4m5 4V6m5 9v-6m5 6V4',
  account: 'M3 5h18v14H3zM6 10h4m3 0h5m-12 4h4m3 0h5',
};
export const ico = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${icon[k]}"/></svg>`;
const nav = [
  ['terminal', 'Terminal', 'trading-terminal'],
  ['market', 'Market', 'stock-market'],
  ['finance', 'Finance', 'finance'],
  ['account', 'Account', 'free-demo-account'],
];
const storage = (place, method, ...args) => {
  try {
    return globalThis[place][method](...args);
  } catch {
    return null;
  }
};
const access = 'tapehouse.access.v1';
export class Workspace {
  constructor(active) {
    this.active = active;
    this.key =
      storage('sessionStorage', 'getItem', access) ||
      storage('localStorage', 'getItem', access) ||
      '';
    this.symbol = new URLSearchParams(location.search).get('symbol') || 'VYRA';
    if (!/^[A-Z]{4}$/.test(this.symbol)) this.symbol = 'VYRA';
    this.guestScene = storage('sessionStorage', 'getItem', 'th.scene') || 'rotation';
    this.guestMinute = Number(storage('sessionStorage', 'getItem', 'th.minute') || 94);
    this.listeners = [];
    this.busy = false;
    this.timer = null;
    this.state = null;
    $('mast').innerHTML =
      `<div class="mast-inner"><a class="brand" href="/trading-terminal/"><img src="/shared/tapehouse_mark.svg" alt="" width="31" height="31">Tapehouse<span class="brand-tag">EXCHANGE</span></a><nav class="top-nav" aria-label="Workspaces">${nav.map(([k, label, path]) => `<a href="/${path}/" ${active === k ? 'aria-current="page"' : ''}>${ico(k)}${label}</a>`).join('')}</nav><div class="mast-end"><span class="paper-flag"><i></i> PAPER ONLY</span><button id="desk-link" type="button">Open free account</button></div></div>`;
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="flash" class="flash" role="status" hidden></div><dialog id="access-dialog" aria-labelledby="access-title"><div class="dialog-bar"><span class="eyebrow">Desk access / Paper only</span><button type="button" id="access-close" aria-label="Close account dialog">×</button></div><h2 id="access-title">Your practice account</h2><p class="muted">No email, broker login or deposit. Start with ₹10,00,000 of virtual cash.</p><div class="switch"><button id="mode-create" type="button">New desk</button><button id="mode-connect" type="button">Reconnect</button></div><form id="access-form"><div id="create-fields"><label>Desk alias<input id="alias" maxlength="24" value="Paper pilot" autocomplete="off"></label><label>Market scenario<select id="scenario"><option value="rotation">Sector rotation</option><option value="range">Range day</option><option value="rebound">Late recovery</option></select></label></div><label id="connect-fields" hidden>Demo access key<input type="password" id="reconnect-key" autocomplete="off" spellcheck="false" placeholder="Your Tapehouse key only"></label><label class="check-line"><input type="checkbox" id="remember"> Remember on this browser</label><p class="small">Otherwise access lasts for this tab. Copy your private key on the Account page if you want to reconnect later.</p><button type="submit" id="access-submit" class="primary wide">Create free demo</button><p role="alert" id="access-error" class="form-error"></p></form></dialog>`,
    );
    $('mast').insertAdjacentHTML(
      'afterend',
      '<div id="load-error" class="service-error" role="alert" hidden><span id="load-message"></span> <button id="retry-load">Retry connection</button></div>',
    );
    $('retry-load').onclick = () => this.refresh();
    document.body.insertAdjacentHTML(
      'beforeend',
      `<dialog id="key-fallback" aria-labelledby="fallback-title"><div class="eyebrow">Browser storage unavailable</div><h2 id="fallback-title">Keep this demo key</h2><p>Access is available in memory on this page only. Save the key before navigating, then reconnect to the same server. Do not share it.</p><label>Private paper key<input id="fallback-key" type="password" readonly autocomplete="off"></label><div class="buttons"><button id="fallback-reveal">Show and select key</button><button class="primary" id="fallback-close">Continue</button></div></dialog>`,
    );
    $('fallback-reveal').onclick = () => {
      $('fallback-key').type = 'text';
      $('fallback-key').focus();
      $('fallback-key').select();
    };
    const clearFallback = () => {
      $('fallback-key').value = '';
      $('fallback-key').type = 'password';
    };
    $('fallback-close').onclick = () => {
      clearFallback();
      $('key-fallback').close();
    };
    $('key-fallback').addEventListener('cancel', clearFallback);
    $('key-fallback').addEventListener('close', clearFallback);
    this.mode = 'create';
    $('mode-create').onclick = () => this.authMode('create');
    $('mode-connect').onclick = () => this.authMode('connect');
    $('access-close').onclick = () => $('access-dialog').close();
    $('access-dialog').addEventListener('close', () => {
      $('reconnect-key').value = '';
    });
    $('access-form').onsubmit = async (e) => {
      e.preventDefault();
      await this.authenticate();
    };
    $('desk-link').onclick = () =>
      this.key ? location.assign('/free-demo-account/') : this.auth();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    this.authMode('create');
  }
  authMode(m) {
    this.mode = m;
    $('create-fields').hidden = m !== 'create';
    $('connect-fields').hidden = m === 'create';
    for (const k of ['create', 'connect'])
      $('mode-' + k).setAttribute('aria-pressed', String(k === m));
    $('access-submit').textContent =
      m === 'create' ? 'Create free demo' : 'Reconnect to desk';
    $('access-error').textContent = '';
  }
  auth(mode = 'create') {
    this.pause();
    this.authMode(mode);
    $('access-dialog').showModal();
    $(mode === 'create' ? 'alias' : 'reconnect-key').focus();
  }
  async api(path, data, key = this.key) {
    const r = await fetch(path, {
      method: data ? 'POST' : 'GET',
      headers: {
        ...(key ? { 'X-Tapehouse-Key': key } : {}),
        ...(data ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(data ? { body: JSON.stringify(data) } : {}),
    });
    let value;
    try {
      value = await r.json();
    } catch {
      throw Error('Paper server did not return a desk. Refresh to reconnect.');
    }
    if (!r.ok) {
      const e = Error(value.error || 'Paper request failed.');
      e.status = r.status;
      throw e;
    }
    return value;
  }
  query() {
    return (
      '?' +
      new URLSearchParams({
        symbol: this.symbol,
        scene: this.guestScene,
        minute: String(this.guestMinute),
      })
    );
  }
  forget() {
    for (const p of ['sessionStorage', 'localStorage']) storage(p, 'removeItem', access);
    this.key = '';
  }
  async authenticate() {
    if (this.busy) return;
    this.busy = true;
    $('access-submit').disabled = true;
    try {
      let key, state;
      if (this.mode === 'create') {
        const a = await this.api(
          '/api/accounts?symbol=' + encodeURIComponent(this.symbol),
          { alias: $('alias').value, scene: $('scenario').value },
          '',
        );
        ({ key, state } = a);
      } else {
        key = $('reconnect-key').value.trim();
        if (!/^th_[A-Za-z0-9_-]{43}$/.test(key))
          throw Error('Enter a Tapehouse demo access key, not a password.');
        state = await this.api('/api/view' + this.query(), null, key);
      }
      this.forget();
      this.key = key;
      const place = $('remember').checked ? 'localStorage' : 'sessionStorage';
      storage(place, 'setItem', access, key);
      const stored = storage(place, 'getItem', access) === key;
      $('access-dialog').close();
      this.apply(state);
      if (!stored) {
        $('fallback-key').value = key;
        $('key-fallback').showModal();
      }
      this.note(
        stored
          ? 'Desk connected. Virtual funds only.'
          : 'This browser blocked storage. Copy your demo key before leaving.',
        !stored,
      );
    } catch (e) {
      $('access-error').textContent = e.message;
    } finally {
      this.busy = false;
      $('access-submit').disabled = false;
    }
  }
  on(fn) {
    this.listeners.push(fn);
  }
  apply(v) {
    $('load-error').hidden = true;
    this.state = v;
    this.symbol = v.symbol;
    $('desk-link').textContent = v.desk ? '◉ ' + v.desk.alias : 'Open free account';
    for (const f of this.listeners) f(v);
    this.syncClock();
  }
  async refresh() {
    if (this.busy) return;
    this.busy = true;
    try {
      this.apply(await this.api('/api/view' + this.query()));
    } catch (e) {
      this.pause();
      try {
        if (e.status === 401) {
          this.forget();
          this.apply(await this.api('/api/view' + this.query()));
          this.note(
            'Saved demo key was not recognised on this server. Showing guest view.',
            true,
          );
          return;
        }
        if (e.status === 400) {
          this.symbol = 'VYRA';
          this.guestScene = 'rotation';
          this.guestMinute = 94;
          this.apply(await this.api('/api/view' + this.query()));
          this.note('Invalid replay link. Opened the default instrument instead.', true);
          return;
        }
      } catch {}
      $('load-message').textContent = this.state
        ? 'Connection interrupted. Values shown are from the last confirmed update.'
        : 'The paper desk could not load. Check the server connection.';
      $('load-error').hidden = false;
    } finally {
      this.busy = false;
    }
  }
  async command(action, v = this.state?.desk?.version) {
    if (this.busy) return false;
    if (!this.key) {
      this.auth();
      return false;
    }
    this.busy = true;
    try {
      const nonce = Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join('');
      this.apply(
        await this.api('/api/change?symbol=' + encodeURIComponent(this.symbol), {
          action,
          nonce,
          version: v,
        }),
      );
      return true;
    } catch (e) {
      this.pause();
      if (e.status === 409 || !e.status) {
        try {
          this.apply(await this.api('/api/view' + this.query()));
        } catch {}
      }
      this.note(
        e.status
          ? e.message
          : 'No confirmation received. Check the blotter and refresh before retrying.',
        true,
      );
      return false;
    } finally {
      this.busy = false;
    }
  }
  async select(symbol) {
    if (this.busy || !this.state.rows.some((r) => r.symbol === symbol)) return;
    this.symbol = symbol;
    try {
      history.replaceState(null, '', '?symbol=' + encodeURIComponent(symbol));
    } catch {}
    await this.refresh();
  }
  note(text, error = false) {
    const n = $('flash');
    n.hidden = false;
    n.textContent = text;
    n.dataset.error = error ? 'yes' : 'no';
    clearTimeout(this.hideNote);
    this.hideNote = setTimeout(() => (n.hidden = true), 5500);
  }
  controls() {
    const n = $('replay-controls');
    if (!n) return;
    n.innerHTML = `<button id="guest-settings" type="button" aria-label="Guest replay settings" title="Guest replay settings">↺</button><span class="sim-clock"><i></i><b id="sim-clock">—</b> IST</span><select id="jump" aria-label="Minutes per step"><option value="1">1 min</option><option value="5">5 min</option><option value="15">15 min</option></select><button id="step" type="button" title="Advance the simulated clock">Step +</button><button id="play" type="button" class="play">▶ Play</button>`;
    document.body.insertAdjacentHTML(
      'beforeend',
      `<dialog id="guest-dialog" aria-labelledby="guest-title"><div class="eyebrow">Guest replay settings</div><h2 id="guest-title">Explore a session</h2><p class="small">Guest rewinds never change an account, an order or a fill.</p><label>Scenario<select id="guest-scene"><option value="rotation">Sector rotation</option><option value="range">Range day</option><option value="rebound">Late recovery</option></select></label><label>Start at · IST<select id="guest-start"><option value="0">09:15 · opening print</option><option value="94" selected>10:49 · mid-morning</option><option value="240">13:15 · afternoon</option><option value="373">15:28 · before close</option></select></label><div class="buttons"><button id="guest-go" class="primary">Load guest replay</button><button id="guest-close">Cancel</button></div></dialog>`,
    );
    $('guest-settings').onclick = () => {
      if (this.key) return;
      this.pause();
      $('guest-scene').value = this.guestScene;
      $('guest-dialog').showModal();
    };
    $('guest-close').onclick = () => $('guest-dialog').close();
    $('guest-go').onclick = async () => {
      if (this.key || this.busy) return;
      this.guestScene = $('guest-scene').value;
      this.guestMinute = Number($('guest-start').value);
      storage('sessionStorage', 'setItem', 'th.minute', String(this.guestMinute));
      storage('sessionStorage', 'setItem', 'th.scene', this.guestScene);
      $('guest-dialog').close();
      await this.refresh();
    };
    $('step').onclick = () => this.step();
    $('play').onclick = () => {
      if (this.timer) this.pause();
      else if (this.state && this.state.t < this.state.last) {
        this.timer = setInterval(() => this.step(), 1450);
        this.syncClock();
        void this.step();
      }
    };
  }
  async step() {
    const s = this.state;
    if (!s || this.busy) return;
    const n = Number($('jump')?.value || 1);
    if (s.t >= s.last) {
      this.pause();
      return;
    }
    if (this.key) await this.command({ type: 'advance', minutes: n });
    else {
      this.guestMinute = Math.min(s.last, s.t + n);
      storage('sessionStorage', 'setItem', 'th.minute', String(this.guestMinute));
      await this.refresh();
    }
  }
  pause() {
    clearInterval(this.timer);
    this.timer = null;
    this.syncClock();
  }
  syncClock() {
    if (!$('sim-clock') || !this.state) return;
    $('guest-settings').hidden = !!this.state.desk;
    $('sim-clock').textContent = this.state.clock;
    const end = this.state.t >= this.state.last;
    if (end) {
      clearInterval(this.timer);
      this.timer = null;
    }
    $('play').textContent = end ? 'Closed' : this.timer ? 'Ⅱ Pause' : '▶ Play';
    $('play').setAttribute('aria-pressed', String(!!this.timer));
    $('play').disabled = $('step').disabled = end;
  }
}
export function spark(values, w = 100, h = 28) {
  if (!values.length) return '';
  const lo = Math.min(...values),
    hi = Math.max(...values);
  const path = values
    .map(
      (v, i) =>
        `${i ? 'L' : 'M'}${((i * (w - 2)) / Math.max(1, values.length - 1) + 1).toFixed(2)},${(h - 2 - ((v - lo) / Math.max(1, hi - lo)) * (h - 4)).toFixed(2)}`,
    )
    .join(' ');
  return `<svg class="spark" aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.45" vector-effect="non-scaling-stroke"/></svg>`;
}

// Redraw pixel-based SVG axes as their panel changes size, not only on the next replay tick.
const measurements = new WeakMap();
export function redrawOnResize(node, draw) {
  if (!globalThis.ResizeObserver) return;
  const current = measurements.get(node);
  if (current) {
    current.draw = draw;
    return;
  }
  const o = { draw, w: node.clientWidth, h: node.clientHeight };
  measurements.set(node, o);
  const observer = new ResizeObserver(() => {
    const w = node.clientWidth,
      h = node.clientHeight;
    if (w && h && (o.w !== w || o.h !== h)) {
      o.w = w;
      o.h = h;
      o.draw();
    }
  });
  observer.observe(node);
}
