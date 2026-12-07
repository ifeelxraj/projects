import { deskStudy as lotreliefStudy } from '../free-demo-account/demo_account_lot_relief_cases.mjs';
import { deskStudy as exitdepthStudy } from './trading_terminal_exit_depth_cases.mjs';
import { deskStudy as tailriskStudy } from '../stock-market/stock_market_tail_risk_cases.mjs';
import { deskStudy as sinkingStudy } from '../finance/finance_sinking_fund_cases.mjs';
import { deskStudy as unitreturnStudy } from '../free-demo-account/demo_account_unit_return_cases.mjs';
import { deskStudy as bracketStudy } from './trading_terminal_bracket_cases.mjs';
import { deskStudy as benchmarkStudy } from '../stock-market/stock_market_benchmark_cases.mjs';
import { deskStudy as calendarStudy } from '../finance/finance_cash_calendar_cases.mjs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import {
  payoffStudy,
  payoffCases,
  checkPayoff,
  runPayoff,
} from '../finance/finance_payoff_cases.mjs';
import {
  drawdownStudy,
  drawdownCases,
  checkDrawdown,
} from '../stock-market/stock_market_drawdown_cases.mjs';
import { runDrawdown } from '../stock-market/stock_market_drawdown.mjs';
import {
  executionStudy,
  executionCases,
  checkExecution,
} from './trading_terminal_execution_cases.mjs';
import { runExecution } from './trading_terminal_execution.mjs';
export const studyList = [
  { ...payoffStudy, make: payoffCases, check: checkPayoff, run: runPayoff },
  { ...drawdownStudy, make: drawdownCases, check: checkDrawdown, run: runDrawdown },
  { ...executionStudy, make: executionCases, check: checkExecution, run: runExecution },
  calendarStudy,
  benchmarkStudy,
  bracketStudy,
  unitreturnStudy,
  sinkingStudy,
  tailriskStudy,
  exitdepthStudy,
  lotreliefStudy,
];
export const span = 40;
export const publicStudy = ({ key, prefix, count, title, subtitle, fields, slug }) => ({
  key,
  prefix,
  count,
  title,
  subtitle,
  fields,
  slug,
});
export function studyAt(id) {
  if (typeof id !== 'string' || !/^([A-Z])-\d{4}$/.test(id))
    throw RangeError('Choose a study ID such as D-0001.');
  const s = studyList.find((b) => b.prefix === id[0]),
    n = Number(id.slice(2));
  if (!s || n < 1 || n > s.count)
    throw RangeError('Study ID is outside the reference shelf.');
  return studyLocation(s, n);
}
// Canonical location for a registered source schema, including the actual length of the final shard.
export function studyLocation(s, n) {
  if (!Number.isSafeInteger(n) || n < 1 || n > s.count)
    throw RangeError('Study number outside its series.');
  const shard = Math.floor((n - 1) / span);
  return {
    s,
    n,
    offset: (n - 1) % span,
    rows: Math.min(span, s.count - shard * span),
    relative: `projects/${s.slug}/studies/${s.key}/${s.stem}_${String(shard + 1).padStart(3, '0')}.jsonl`,
  };
}
export function validateInputs(s, v) {
  if (
    v === null ||
    typeof v !== 'object' ||
    Array.isArray(v) ||
    Object.keys(v).length !== s.fields.length ||
    !s.fields.every((f) => Object.hasOwn(v, f.key))
  )
    throw Error('Use exactly the listed experiment inputs.');
  for (const f of s.fields) {
    const x = v[f.key];
    if (
      f.options
        ? !f.options.some((o) => o.value === x)
        : !Number.isSafeInteger(x) || x < f.min || x > f.max
    )
      throw RangeError('Invalid ' + f.label + '.');
  }
  return Object.fromEntries(s.fields.map((f) => [f.key, v[f.key]]));
}
export class StudyStore {
  constructor(root = fileURLToPath(new URL('../../', import.meta.url))) {
    this.root = root;
    this.cache = new Map();
  }
  async get(id) {
    const { s, relative, offset, rows: expectedRows } = studyAt(id);
    let rows = this.cache.get(relative);
    if (!rows) {
      try {
        const text = await readFile(join(this.root, relative), 'utf8');
        if (!text.endsWith('\n') || text.length > 200000) throw Error();
        rows = text
          .trimEnd()
          .split('\n')
          .map((x) => JSON.parse(x));
        if (
          rows.length !== expectedRows ||
          !rows.every((r, i) => {
            const l = studyAt(r.id);
            return (
              l.relative === relative &&
              l.offset === i &&
              r.expected &&
              validateInputs(s, r.inputs)
            );
          })
        )
          throw Error();
      } catch {
        const e = Error('Verified study shard unavailable.');
        e.status = 503;
        throw e;
      }
      if (this.cache.size >= 8) this.cache.delete(this.cache.keys().next().value);
    } else this.cache.delete(relative);
    this.cache.set(relative, rows);
    return rows[offset];
  }
}
