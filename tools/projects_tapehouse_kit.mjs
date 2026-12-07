import { StudyService } from '../projects/trading-terminal/trading_terminal_study_service.mjs';
import { studyReceipt } from '../projects/trading-terminal/public/shared/tapehouse_study_receipt.mjs';
import { evidenceCSV } from '../projects/trading-terminal/public/shared/tapehouse_evidence.mjs';
import {
  studyList,
  studyAt,
  span,
} from '../projects/trading-terminal/trading_terminal_studies.mjs';
import { offlineBooks } from './projects_tapehouse_offline_books.mjs';
import {
  BOOKS,
  PER_BOOK,
  PER_SHARD,
  codeAt,
  locate,
} from '../projects/trading-terminal/public/shared/tapehouse_books.mjs';
// Build only from a reviewed manifest; never copy a live desk database, keys, node_modules or arbitrary files.
import { mkdir, copyFile, writeFile, readFile } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import {
  fresh,
  place,
  advance,
  fillsCSV,
} from '../projects/trading-terminal/trading_terminal_exchange.mjs';
import { sample, csvPlan } from '../projects/finance/finance_runway.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
if (!process.argv[2])
  throw Error('Usage: node tools/projects_tapehouse_kit.mjs NEW_OUTPUT_DIRECTORY');
const out = resolve(process.argv[2]);
await mkdir(dirname(out), { recursive: true });
await mkdir(out);
const files = [];
const manifests = {
  finance: [
    'finance_runway.mjs',
    'finance_runway.test.mjs',
    'public/finance.css',
    'public/finance_desk.mjs',
  ],
  'stock-market': [
    'stock_market_tape.mjs',
    'stock_market_tape.test.mjs',
    'stock_market_alerts.mjs',
    'stock_market_alerts.test.mjs',
    'public/stock_market_candles.mjs',
    'public/market.css',
    'public/market_desk.mjs',
  ],
  'free-demo-account': [
    'demo_account_store.mjs',
    'demo_account_store.test.mjs',
    'demo_account_debrief.mjs',
    'demo_account_debrief.test.mjs',
    'public/account.css',
    'public/account_desk.mjs',
  ],
  'trading-terminal': [
    'trading_terminal_exchange.mjs',
    'trading_terminal_exchange.test.mjs',
    'trading_terminal_http.test.mjs',
    'trading_terminal_server.mjs',
    'trading_terminal_desk.mjs',
    'trading_terminal_audit.mjs',
    'browser/package-lock.json',
    'browser/package.json',
    'browser/trading_terminal_journey.mjs',
    'browser/trading_terminal_studies_journey.mjs',
    'browser/trading_terminal_liquidity_journey.mjs',
    'browser/trading_terminal_study_walk.mjs',
    'browser/trading_terminal_research_journey.mjs',
    'browser/trading_terminal_fieldbook_journey.mjs',
    'public/terminal.css',
    'public/terminal_desk.mjs',
    'public/terminal_chart.mjs',
    'public/shared/tapehouse_shell.mjs',
    'public/shared/tapehouse_plot.mjs',
    'public/shared/tapehouse_mark.svg',
    'public/shared/tapehouse_base.css',
  ],
};
for (const b of studyList)
  for (let k = 1; k <= b.count; k += span) {
    const relative = studyAt(b.prefix + '-' + String(k).padStart(4, '0')).relative;
    manifests[b.slug].push(relative.slice(('projects/' + b.slug + '/').length));
  }
manifests.finance.push(
  'finance_payoff.mjs',
  'finance_payoff.test.mjs',
  'finance_payoff_cases.mjs',
  'finance_payoff_cases.test.mjs',
  'finance_payoff_report.mjs',
);
manifests['trading-terminal'].push(
  'public/shared/tapehouse_studies.html',
  'public/shared/tapehouse_studies.css',
  'public/shared/tapehouse_studies.mjs',
  'public/shared/tapehouse_study_receipt.mjs',
  'trading_terminal_studies.mjs',
  'trading_terminal_studies.test.mjs',
  'trading_terminal_study_service.mjs',
  'trading_terminal_study_service.test.mjs',
  'trading_terminal_study_cli.mjs',
  'trading_terminal_study_cli.test.mjs',
  'trading_terminal_execution_report.mjs',
  'trading_terminal_studies_http.test.mjs',
);
manifests['stock-market'].push('stock_market_drawdown_report.mjs');
manifests['finance'].push(
  'finance_cash_calendar.mjs',
  'finance_cash_calendar.test.mjs',
  'finance_cash_calendar_cases.mjs',
  'finance_cash_calendar_cases.test.mjs',
  'finance_cash_calendar_report.mjs',
  'finance_cash_calendar_report.test.mjs',
);
manifests['stock-market'].push(
  'stock_market_benchmark.mjs',
  'stock_market_benchmark.test.mjs',
  'stock_market_benchmark_cases.mjs',
  'stock_market_benchmark_cases.test.mjs',
  'stock_market_benchmark_report.mjs',
  'stock_market_benchmark_report.test.mjs',
);
manifests['trading-terminal'].push(
  'trading_terminal_bracket.mjs',
  'trading_terminal_bracket.test.mjs',
  'trading_terminal_bracket_cases.mjs',
  'trading_terminal_bracket_cases.test.mjs',
  'trading_terminal_bracket_report.mjs',
  'trading_terminal_bracket_report.test.mjs',
);
manifests['free-demo-account'].push(
  'demo_account_unit_return.mjs',
  'demo_account_unit_return.test.mjs',
  'demo_account_unit_return_cases.mjs',
  'demo_account_unit_return_cases.test.mjs',
  'demo_account_unit_return_report.mjs',
  'demo_account_unit_return_report.test.mjs',
);
manifests['finance'].push(
  'finance_sinking_fund.mjs',
  'finance_sinking_fund.test.mjs',
  'finance_sinking_fund_cases.mjs',
  'finance_sinking_fund_cases.test.mjs',
  'finance_sinking_fund_report.mjs',
  'finance_sinking_fund_report.test.mjs',
);
manifests['stock-market'].push(
  'stock_market_tail_risk.mjs',
  'stock_market_tail_risk.test.mjs',
  'stock_market_tail_risk_cases.mjs',
  'stock_market_tail_risk_cases.test.mjs',
  'stock_market_tail_risk_report.mjs',
  'stock_market_tail_risk_report.test.mjs',
);
manifests['trading-terminal'].push(
  'trading_terminal_exit_depth.mjs',
  'trading_terminal_exit_depth.test.mjs',
  'trading_terminal_exit_depth_cases.mjs',
  'trading_terminal_exit_depth_cases.test.mjs',
  'trading_terminal_exit_depth_report.mjs',
  'trading_terminal_exit_depth_report.test.mjs',
);
manifests['free-demo-account'].push(
  'demo_account_lot_relief.mjs',
  'demo_account_lot_relief.test.mjs',
  'demo_account_lot_relief_cases.mjs',
  'demo_account_lot_relief_cases.test.mjs',
  'demo_account_lot_relief_report.mjs',
  'demo_account_lot_relief_report.test.mjs',
);
const additions = {
  finance: ['finance_reserve_lab', 'finance_reserve_cases'],
  'stock-market': [
    'stock_market_window',
    'stock_market_window_cases',
    'stock_market_drawdown',
    'stock_market_drawdown_cases',
  ],
  'free-demo-account': [
    'demo_account_lot_lab',
    'demo_account_lot_cases',
    'demo_account_shortfall',
  ],
  'trading-terminal': [
    'trading_terminal_ladder_lab',
    'trading_terminal_ladder_cases',
    'trading_terminal_fieldbook_lesson',
    'trading_terminal_execution',
    'trading_terminal_execution_cases',
  ],
};
for (const b of BOOKS) {
  for (const n of additions[b.slug]) manifests[b.slug].push(n + '.mjs', n + '.test.mjs');
  for (let n = 1; n <= PER_BOOK; n += PER_SHARD)
    manifests[b.slug].push(
      locate(codeAt(b, n)).path.slice(('projects/' + b.slug + '/').length),
    );
}
manifests['trading-terminal'].push(
  'trading_terminal_fieldbooks.md',
  'trading_terminal_scenario_room.md',
  'trading_terminal_liquidity_guide.md',
  'trading_terminal_research_guide.md',
  'trading_terminal_books.test.mjs',
  'trading_terminal_practice_cli.mjs',
  'trading_terminal_practice_cli.test.mjs',
  'trading_terminal_fieldbook_store.mjs',
  'trading_terminal_fieldbook_http.test.mjs',
  'public/shared/tapehouse_books.mjs',
  'public/shared/tapehouse_answers.mjs',
  'public/shared/tapehouse_fieldbook.html',
  'public/shared/tapehouse_fieldbook.mjs',
  'public/shared/tapehouse_fieldbook.css',
  'public/shared/tapehouse_evidence.mjs',
  'public/shared/tapehouse_notebook.mjs',
  'trading_terminal_notebook.test.mjs',
  'trading_terminal_worksheet.test.mjs',
  'public/shared/tapehouse_worksheet.mjs',
  'public/shared/tapehouse_case_plot.mjs',
  'trading_terminal_evidence.test.mjs',
  'trading_terminal_plot_gaps.test.mjs',
);
for (const [name, items] of Object.entries(manifests))
  for (const item of ['README.md', 'Makefile', 'public/index.html', ...items]) {
    const rel = 'projects/' + name + '/' + item,
      dst = join(out, rel);
    await mkdir(dirname(dst), { recursive: true });
    await copyFile(join(root, rel), dst);
    files.push(rel);
  }
async function emit(name, text) {
  await mkdir(dirname(join(out, name)), { recursive: true });
  await writeFile(join(out, name), text, { flag: 'wx' });
  files.push(name);
}
await emit(
  'start-tapehouse.mjs',
  `// Local-only portable launcher. No package install or credentials.\nimport {serve} from './projects/trading-terminal/trading_terminal_server.mjs';\nawait serve({host:'127.0.0.1'});\nconsole.log('On this computer, open http://127.0.0.1:'+(process.env.PORT||4310)+'/ in your browser. Press Ctrl+C to stop.');\n`,
);
const s = fresh('rotation'),
  ticket = { symbol: 'VYRA', side: 'buy', kind: 'market', qty: 10, limit: null };
place(s, ticket);
advance(s, 5);
place(s, { ...ticket, side: 'sell' });
await emit('examples/round-trip-fills.csv', fillsCSV(s));
await emit('examples/cash-flow.csv', csvPlan(sample));
await emit(
  'tools/projects_tapehouse_study_io.mjs',
  await readFile(join(root, 'tools', 'projects_tapehouse_study_io.mjs'), 'utf8'),
);
await emit(
  'tools/projects_tapehouse_studies.mjs',
  await readFile(join(root, 'tools', 'projects_tapehouse_studies.mjs'), 'utf8'),
);
const studyService = new StudyService(),
  reference = await studyService.evaluate('E-0050');
await emit(
  'examples/X-0016-reference-ledger.csv',
  evidenceCSV((await studyService.evaluate('X-0016')).report.table),
);
await emit(
  'examples/L-0129-end-flat-receipt.json',
  JSON.stringify(
    studyReceipt(await studyService.evaluate('L-0129', { schedule: 'flat' })),
    null,
    2,
  ) + '\n',
);
await emit(
  'examples/U-0113-reference-receipt.json',
  JSON.stringify(studyReceipt(await studyService.evaluate('U-0113')), null, 2) + '\n',
);
await emit(
  'examples/E-0050-reference-attribution.csv',
  evidenceCSV(reference.report.components),
);
await emit(
  'examples/E-0050-reference-receipt.json',
  JSON.stringify(studyReceipt(reference), null, 2) + '\n',
);
await emit(
  'START-HERE.txt',
  `TAPEHOUSE / PAPER EXCHANGE\n==========================\nFour separate projects. One local fictional market. No email, deposit, API key or broker.\n\nNo-install practice: extract the archive and open Open-Fieldbooks.html. The four offline books include every case. No network or account.\n\nFor the full exchange and persistent paper accounts:\n1. Extract the whole archive into a writable folder. Keep the four projects together.\n2. With Node.js 22.13 or newer installed, open a terminal in the extracted folder.\n3. Run:  node start-tapehouse.mjs\n4. Open the address it prints (normally http://127.0.0.1:4310/) on the SAME machine.\n   Do not double-click individual HTML files: the account requires the local SQLite server.\n   Windows, macOS and Linux use the same Node command. No npm install needed to use it.\n\nSCENARIO ROOM · no account needed\n- With the server running, open /labs/?case=E-0050. Compare a block order and five clips against the same close.\n- Switch to D-0001 for two-loan payoff or P-0001 for a whole-share drawdown window.\n- For goal funding, historical loss tails, executable exits and lot relief, open G-0004, R-0053, X-0016 or L-0129. See projects/trading-terminal/trading_terminal_research_guide.md.\n- Compare examples/X-0016-reference-ledger.csv with the screen. Verify examples/L-0129-end-flat-receipt.json to reproduce a changed schedule.\n- Four liquidity experiments: C-0182 payday timing, V-0025 volume weights, B-0001 bracket ambiguity, U-0113 cash-flow-adjusted returns.\n- Verify a downloaded receipt locally: node projects/trading-terminal/trading_terminal_study_cli.mjs verify examples/U-0113-reference-receipt.json\n- See projects/trading-terminal/trading_terminal_liquidity_guide.md for worked examples and assumptions.\n- See projects/trading-terminal/trading_terminal_scenario_room.md. Reproduce every reference with node tools/projects_tapehouse_studies.mjs check.\n- examples/E-0050-reference-attribution.csv and examples/E-0050-reference-receipt.json are clean, fictional reference exports.\n\nFIRST REPLAY · compare your own CSV to examples/round-trip-fills.csv\n- Account: create a free desk with an invented alias and Sector rotation. It opens at 10:49 IST.\n- Market: compare VYRA with Paper 8; you can star it or arm a below-1334.50 alert.\n- Terminal: buy 10 VYRA at market; review and confirm. Choose 5 min, press Step once, sell all 10.\n- Account: see the two fills. Market movement -1.50 INR, crossing cost 3.00, fees 2.00: net -6.50.\n  Export the actual journal; the market alert stamps the first eligible 10:51 close, not the 10:54 endpoint.\n- Finance: the sample base ends at 379000 INR; cutting flexible spending by 6000 per month ends at 451000.\n  Export your monthly ledger and compare it with examples/cash-flow.csv. Saving a plan never spends cash.\n\nIn the account tab, deliberately reveal and save your DEMO key before signing out if you want to return.\nKeys only work with the same database. All data is fictional; do not enter real financial details.\nStop with Ctrl+C. Restarting uses projects/trading-terminal/build/tapehouse.sqlite by default.\nKeep that database private, along with any SQLite sidecar files; don't share a used copy of the kit.\nThe archive starts clean and contains no accounts, paid services, real credentials or live prices.\n`,
);
files.push(...(await offlineBooks(out)));
const hashes = [];
for (const rel of files.sort())
  hashes.push(
    createHash('sha256')
      .update(await readFile(join(out, rel)))
      .digest('hex') +
      '  ' +
      rel,
  );
await writeFile(join(out, 'SHA256SUMS.txt'), hashes.join('\n') + '\n', { flag: 'wx' });
console.log(
  `Built Tapehouse: ${files.length} manifest-checked source, guide and example files (no private database).`,
);
