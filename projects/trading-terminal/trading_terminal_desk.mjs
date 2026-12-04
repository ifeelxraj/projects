import { debrief } from '../free-demo-account/demo_account_debrief.mjs';
import { emptyAlerts, arm, sweep, disarm } from '../stock-market/stock_market_alerts.mjs';
import {
  START,
  LAST,
  bar,
  overview,
  book,
  bulletin,
  history,
  instrument,
  instruments,
  scenarios,
  time,
} from '../stock-market/stock_market_tape.mjs';
import {
  fresh,
  balances,
  place,
  advance,
  cancel,
  CAPITAL,
  FEE,
} from './trading_terminal_exchange.mjs';
import { validatePlan } from '../finance/finance_runway.mjs';
export function sheet(scene) {
  return {
    exchange: fresh(scene),
    watch: ['VYRA', 'NILA', 'REVA'],
    plan: null,
    alerts: emptyAlerts(),
  };
}
export function change(s, a) {
  const keys = (...ks) => {
    if (
      !a ||
      typeof a !== 'object' ||
      Array.isArray(a) ||
      Object.keys(a).length !== ks.length + 1 ||
      !ks.every((k) => Object.hasOwn(a, k))
    )
      throw Error('Unexpected command fields.');
  };
  switch (a?.type) {
    case 'order':
      keys('order');
      place(s.exchange, a.order);
      break;
    case 'cancel':
      keys('id');
      cancel(s.exchange, a.id);
      break;
    case 'alert':
      keys('symbol', 'direction', 'target');
      arm(
        (s.alerts ??= emptyAlerts()),
        s.exchange.scene,
        s.exchange.t,
        a.symbol,
        a.direction,
        a.target,
      );
      break;
    case 'disarm':
      keys('id');
      disarm((s.alerts ??= emptyAlerts()), a.id);
      break;
    case 'advance': {
      const from = s.exchange.t;
      keys('minutes');
      advance(s.exchange, a.minutes);
      if (s.alerts) sweep(s.alerts, s.exchange.scene, from, s.exchange.t);
      break;
    }
    case 'watch':
      keys('symbol', 'on');
      instrument(a.symbol);
      if (typeof a.on !== 'boolean') throw Error('Invalid watch preference.');
      s.watch = s.watch.filter((x) => x !== a.symbol);
      if (a.on) s.watch.push(a.symbol);
      break;
    case 'plan':
      keys('plan');
      s.plan = validatePlan(a.plan);
      break;
    case 'reset':
      keys('scene', 'confirm');
      if (a.confirm !== 'RESET')
        throw Error('Type RESET to replace the simulated session.');
      s.exchange = fresh(a.scene);
      s.alerts = emptyAlerts();
      break;
    default:
      throw Error('Unknown desk command.');
  }
}
export function view(d, symbol, guestScene = 'rotation', guestMinute = START) {
  instrument(symbol);
  const x = d?.sheet.exchange,
    scene = x?.scene ?? guestScene,
    t = x?.t ?? guestMinute;
  if (typeof scene !== 'string' || !Object.hasOwn(scenarios, scene))
    throw Error('Choose a listed scenario.');
  const bars = history(symbol, scene, t),
    rows = overview(scene, t),
    basket = bars.map(({ t: i }) =>
      Math.round(
        (instruments.reduce((n, a) => n + (bar(a.symbol, scene, i).c / a.base - 1), 0) *
          10000) /
          instruments.length,
      ),
    );
  return {
    desk: d ? { id: d.id, alias: d.alias, version: d.version } : null,
    scene,
    scenarios,
    t,
    clock: time(t),
    start: START,
    last: LAST,
    capital: CAPITAL,
    fee: FEE,
    symbol,
    rows,
    bars,
    basket,
    book: book(symbol, scene, t, x?.used),
    news: bulletin(t),
    watch: d?.sheet.watch ?? [],
    alerts: d?.sheet.alerts?.entries ?? [],
    plan: d?.sheet.plan ?? null,
    account: x
      ? {
          ...balances(x),
          debrief: debrief(x, CAPITAL),
          orders: x.orders,
          fills: x.fills,
          trail: x.trail,
        }
      : null,
  };
}
