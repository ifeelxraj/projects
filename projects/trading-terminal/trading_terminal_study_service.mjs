import { deskReport as lotreliefReport } from '../free-demo-account/demo_account_lot_relief_report.mjs';
import { deskReport as exitdepthReport } from './trading_terminal_exit_depth_report.mjs';
import { deskReport as tailriskReport } from '../stock-market/stock_market_tail_risk_report.mjs';
import { deskReport as sinkingReport } from '../finance/finance_sinking_fund_report.mjs';
import { deskReport as unitreturnReport } from '../free-demo-account/demo_account_unit_return_report.mjs';
import { deskReport as bracketReport } from './trading_terminal_bracket_report.mjs';
import { deskReport as benchmarkReport } from '../stock-market/stock_market_benchmark_report.mjs';
import { deskReport as calendarReport } from '../finance/finance_cash_calendar_report.mjs';
import { isDeepStrictEqual } from 'node:util';
import {
  studyAt,
  studyList,
  publicStudy,
  validateInputs,
  StudyStore,
} from './trading_terminal_studies.mjs';
import { payoffReport } from '../finance/finance_payoff_report.mjs';
import { drawdownReport } from '../stock-market/stock_market_drawdown_report.mjs';
import { executionReport } from './trading_terminal_execution_report.mjs';
const presenters = {
  lotrelief: lotreliefReport,
  exitdepth: exitdepthReport,
  tailrisk: tailriskReport,
  sinking: sinkingReport,
  unitreturn: unitreturnReport,
  bracket: bracketReport,
  benchmark: benchmarkReport,
  calendar: calendarReport,
  payoff: payoffReport,
  drawdown: drawdownReport,
  execution: executionReport,
};
export class StudyService {
  constructor(store = new StudyStore()) {
    this.store = store;
  }
  index() {
    return {
      labs: studyList.map(publicStudy),
      total: studyList.reduce((n, s) => n + s.count, 0),
    };
  }
  async evaluate(id, overrides) {
    const { s } = studyAt(id),
      c = await this.store.get(id);
    const baseline = validateInputs(s, c.inputs),
      base = s.run(baseline);
    if (!isDeepStrictEqual(base.scores, c.expected)) {
      const e = Error('Reference result does not match the model.');
      e.status = 503;
      throw e;
    }
    if (
      overrides !== undefined &&
      (overrides === null || typeof overrides !== 'object' || Array.isArray(overrides))
    )
      throw Error('Use an object of named inputs.');
    const inputs = validateInputs(s, { ...baseline, ...overrides }),
      modified = !isDeepStrictEqual(baseline, inputs),
      run = modified ? s.run(inputs) : base;
    return {
      id,
      lab: publicStudy(s),
      baseline,
      inputs,
      modified,
      referenceScores: base.scores,
      referenceMetrics: modified ? presenters[s.key](baseline, base).metrics : null,
      report: presenters[s.key](inputs, run),
    };
  }
}
