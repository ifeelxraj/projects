# Tapehouse scenario room

This guide covers the **original three read-only experiments**, not new accounts. The [four additional liquidity labs](trading_terminal_liquidity_guide.md) extend the same room without replacing these references. Each starts with a reproducible, independently checked reference. Edit its assumptions, press **Compare changes**, then inspect the reference and the new result side by side. Reset restores the original. Reloading or following the case link opens the reference, not the most recent draft. No debt details, account key, live quote or broker connection is needed.

From the repository root, run `node projects/trading-terminal/trading_terminal_server.mjs` (Node 22.13+) and open `http://127.0.0.1:4310/labs/` on the same computer. From an extracted Tapehouse kit, run `node start-tapehouse.mjs` and add `/labs/` to its printed address. **Scenario room needs the local Node server**; `Open-Fieldbooks.html` is the separate no-Node decision reader.

| Reference | What you can change | How to read the result |
| --- | --- | --- |
| `/labs/?case=D-0001` · [840 payoff studies](../finance/studies/payoff/) | Loan pair, monthly extra, one-off amount and month | Under the Workshop assumptions both rules take 45 months. Rate-first costs ₹84,119.04 in interest; balance-first costs ₹85,036.61 but retires the first loan one month earlier. |
| `/labs/?case=P-0001` · [840 portfolio studies](../stock-market/studies/drawdown/) | Basket, replay, entry minute and first-asset weight | The 10% VYRA / 90% NILA basket falls **2.10%** from 09:16 to 10:14 IST and does not recover that high in the window. A drawdown uses its preceding peak, not the starting capital. |
| `/labs/?case=E-0050` · [800 execution studies](studies/execution/) | Symbol, intended side, session, target and clip count | The immediate 1,200-share VYRA buy takes 780 and leaves 420 unfilled. Five clips take 1,200. Positive shortfall means worse than arrival; negative means better, **not** realised profit. |

### Reconcile one order yourself

Both paths start at the fictional 10:49 close of ₹1,335.30. Both are marked at the same 11:01 close of ₹1,335.45. The unfilled 420 shares of the block have **₹63** opportunity cost (420 × ₹0.15), not an invented fill. Fees apply only to executed shares.

| E-0050 · signed INR | Block | Five clips |
| --- | ---: | ---: |
| Market timing on filled shares | 0.00 | −936.00 |
| Crossing visible depth | 375.00 | 304.50 |
| Execution fees | 78.00 | 120.00 |
| Unfilled opportunity | 63.00 | 0.00 |
| **Total shortfall** | **516.00** | **−511.50** |

Use the chart's left/right arrow keys or the evidence table to inspect each mark. Export the timeline or the cost breakdown as CSV. **Save study receipt** downloads JSON with the reference inputs/scores, current inputs/scores, and the local method/path/body needed to reproduce the edit. A receipt contains the assumptions you chose; use fictional values before sharing one. The receipt is not an order, an account export or a claim about future costs. The kit includes reference exports for E-0050 in `examples/`.

### Models, references and checks

- **Debt:** [integer monthly ledger](../finance/finance_payoff.mjs) vs a [separate BigInt allocation](../finance/finance_payoff_cases.mjs). Each month's total budget stays fixed after closure; per-loan nominal interest rounds half up to one paisa. The grid covers 5 loan pairs × 7 extras × 4 windfall months × 6 amounts.
- **Portfolio:** [linear high-water scan](../stock-market/stock_market_drawdown.mjs) vs an [exhaustive BigInt peak/trough search](../stock-market/stock_market_drawdown_cases.mjs). Hold whole shares; unallocated money remains cash. Both compare exact ratios before the display rounds to basis points. Five baskets × 3 replay tapes × 7 start times × 8 weights.
- **Execution:** [snapshot/clip model](trading_terminal_execution.mjs) and [four-component account attribution](../free-demo-account/demo_account_shortfall.mjs) vs [actual in-memory IOC tickets and direct BigInt cash reconciliation](trading_terminal_execution_cases.mjs). No retry of unfilled liquidity, no price impact, enough assumed cash/stock. Eight symbols × 5 entry windows × 2 sides × 5 quantities × 2 clip counts.

The 2,480 generated references are stored in 62 shards of 40 one-line records. A record has an ID, its assumptions, and the independently checked result. It is a synthetic scenario, not a new market observation. On either the source tree or the extracted kit:

```sh
node tools/projects_tapehouse_studies.mjs check             # all registered models and canonical shard bytes
node tools/projects_tapehouse_studies.mjs check execution   # just the 800 order experiments
```

From source, `make verify` runs the repository checks. CI also exercises a real packaged browser, including a downloaded receipt replay. Public HTTP endpoints: `GET /api/studies`, `GET /api/studies/E-0050`, `POST /api/studies/E-0050/compare` with JSON such as `{"inputs":{"qty":1201,"side":"sell"}}`. Inputs outside the listed bounded fields fail; the reference remains unchanged.

### Verify this delivery's Git history

The exclusive start is **`18a6420bf09c883a27787cdb5c04cd1406c77a82`**, after the previous fieldbook delivery. Use the final *original* (or its PR merge's second parent), not a newer `main` tip. In a clone with this range:

```sh
start=18a6420bf09c883a27787cdb5c04cd1406c77a82
end=$(git log -1 --format=%H --fixed-strings --grep='docs(tapehouse): publish the three-lab scenario guide and delivery receipt')
git rev-list --count "$start..$end"
python3 tools/projects_tapehouse_study_history.py "$start" "$end" --day 2026-12-05 --complete --expect-originals 2500
```

The read-only audit checks nonempty linear originals, bylines, UTC timestamps, provenance, exact added JSON, distinct inputs and final shard hashes. A fresh bare fetch can be inspected with `--repo PATH`. The three releases add **847 + 846 + 807 = 2,500 original commits**, including 2,480 reference additions and 20 other changes. Merge commits and GitHub's personal contribution readings are separate measurements.
