# Tapehouse / Trading terminal

A cash-only simulated INR exchange. Start reading in [the matcher and ledger](trading_terminal_exchange.mjs). `make test demo` exercises the engine with Node 22.13+. All companies, quotations, liquidity and news are invented. No live market feed, broker execution, leverage, shorting or real funds. This is practice software, not investment advice.

## Start the four desks

From the **repository root**, with Node.js **22.13+** (built-in SQLite), run:

```sh
node projects/trading-terminal/trading_terminal_server.mjs
```

Open **http://127.0.0.1:4310/** on this computer, or use your deployment’s HTTPS address. No `npm install` at runtime. `make serve` in any of the four sibling projects starts the same server. The portable **Tapehouse-paper-exchange** kit has a local-only `node start-tapehouse.mjs` launcher plus two reproducible example CSVs.

| Destination | Try it |
| --- | --- |
| `/trading-terminal/` | View 1/5/15-minute candles, a keyboard-inspectable chart, VWAP and five finite price levels. Review a ticket before it enters the blotter. |
| [`/stock-market/`](../stock-market/) | Filter by sector, compare to the Paper 8 basket, star symbols or arm an alert on a future replay close. |
| [`/free-demo-account/`](../free-demo-account/) | Start with ₹10,00,000 paper cash. See holdings, P&L, costs, practice receipts and a downloadable fill journal. |
| [`/finance/`](../finance/) | Compare cash-flow paths with reserves, a savings goal and a one-off shock. Copy **available** paper cash into a plan without transferring money. |

**First trade in two minutes:** Create a free desk in *Sector rotation*. On VYRA at 10:49 IST, buy 10 at market; choose **5 min → Step +** once; sell all 10. The first fill costs ₹1,335.45 per share, the sale earns ₹1,335.00 per share and the fees total ₹2. Your account now has **₹9,99,993.50** and no position. The debrief explains the **₹6.50 loss**. To explore without an account, use **Guest replay settings** to change the scenario or rewind. On a funded desk the clock only advances, unless you explicitly reset the session.

## Storage and hosting

`PORT` defaults to 4310. Source serves `0.0.0.0` for sandbox previews; set `TAPEHOUSE_HOST=127.0.0.1` for a local-only listener. `TAPEHOUSE_DB` can point to a private SQLite file (default: this folder’s ignored `build/tapehouse.sqlite`). Stop with Ctrl+C. For a shared deployment use HTTPS, restrict file access and mount persistent storage. A public static-file host alone cannot run the account service. Anyone with a valid demo key can manage that simulated desk. No bank credentials, recovery emails, broker APIs or real funds are involved. The app makes requests only to its own origin.

## Execution rules

Orders execute against five finite displayed levels. Market orders cancel any unfilled remainder; DAY limits can fill, rest, be cancelled or expire. Each next minute replenishes the ladder, then working orders match by price and time. Fills use executable prices, not candle highs or lows. A buy limit reserves its maximum cost plus a fictional ₹0.10 fee per share; a sell reserves shares. Cash is integer paise, purchase fees are included in cost basis, and a final sale releases any rounding remainder. The book is a synthetic liquidity source, not a market between different users.

`make audit` drives 100 reproducible order-flow sessions across all three scenarios. An independent BigInt ledger verifies every accepted fill, per-price/minute finite depth, cash, paid fees, realised/unrealised P&L and reserved buying power or shares. Rejected operations must leave the **whole** session unchanged. These are simulated test actions, not commits, market observations or user accounts.

## Verify or package

From the repository root, `make tapehouse-test tapehouse-demo tapehouse-audit` checks all four projects. To create a clean distributable directory, run `node tools/projects_tapehouse_kit.mjs build/Tapehouse` against a **new** output directory. The builder copies only its manifest: no live databases, secrets or browser dependency caches. In a source checkout, the optional UI test uses `npm ci --prefix projects/trading-terminal/browser --ignore-scripts` and `CHROME_PATH=/path/to/chrome node projects/trading-terminal/browser/trading_terminal_journey.mjs build/Tapehouse`. That test creates and removes its own temporary database, not a user’s account.

## Decision fieldbook

Open `/practice/?case=T-0005` for a worked problem, or browse the [6,240 synthetic case records](practice/) in this project. The [four-book guide](../trading-terminal/trading_terminal_fieldbooks.md) explains the coverage, independent validation, CLI, print packets and no-install offline editions.

## Scenario room

Open `/labs/?case=E-0050` to compare one immediate VYRA ticket with five smaller tickets, with no paper order or account access. Mark the unfilled shares, check the four signed cost components, or download a receipt that reproduces an edited experiment. The [three-lab guide and delivery audit](trading_terminal_scenario_room.md) also covers the debt-payoff and portfolio benches, their materialized references and the standalone kit.

## Can the candle identify the exit?

At `/labs/?case=B-0001` the 09:17 bar touches **both** levels of a one-share VYRA bracket. A 09:16 entry of ₹1,283.80 has net outcomes from **−₹0.75 to +₹0.35**, after ₹0.10 per side. Select **First exit** above the ledger to inspect the actual bar. Close prices cannot settle which threshold came first. The [1,200 checked brackets](studies/bracket/) compare open/high/low/close and open/low/high/close traversals; the bench never sends a real or paper order.

## When is break-even executable?

At `/labs/?case=X-0016`, a 950-share VYRA buy takes **660** across the available asks. The 09:28 close marks the position **+₹141.00** net of a hypothetical sale fee, but only **635** shares could be sold across the bids. The first fully executable break-even is **09:29**. Missing full exits are gaps in the chart, not zero P&L. Browse [2,496 independent depth experiments](studies/exitdepth/); no ticket is sent to an account.
