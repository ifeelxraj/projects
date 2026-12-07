# Tapehouse · liquidity and return experiments

These four read-only labs cover liquidity and returns. For goal funding, loss tails, executable exits and lot accounting, see the [research guide](trading_terminal_research_guide.md). The [original three scenario benches](trading_terminal_scenario_room.md) remain available. All numbers are synthetic. No bank details, brokerage, account key, network data or order placement is involved.

From the repository root: `node projects/trading-terminal/trading_terminal_server.mjs` (Node 22.13+). From the extracted kit: `node start-tapehouse.mjs`. Open `/labs/` on the address printed by the local server and choose a lab. A shared case link opens its **unchanged reference**, not another person's draft.

| Open this reference | What to check in the ledger | Coverage and source |
| --- | --- | --- |
| `/labs/?case=C-0182` · Payday liquidity | Day one is Saturday. Pay posts on day 3; the day 2 rent and ₹4,800 one-off come first. A **₹9,740** temporary shortfall coexists with a **positive ₹3,305 month-end**. | [1,260 calendars](../finance/studies/calendar/) · 5 plans × 7 starting weekdays × 3 processing lags × 4 bill dates × 3 amounts. [Integer ledger](../finance/finance_cash_calendar.mjs) vs [cumulative cash checker](../finance/finance_cash_calendar_cases.mjs). |
| `/labs/?case=V-0025` · Volume benchmark | Equal-time close **₹1,332.52**, volume-weighted close **₹1,332.29**. The first bar containing half the cumulative volume ends at **11:37 IST**. These are bar-close proxies, not trade-by-trade VWAP. | [1,200 windows](../stock-market/studies/benchmark/) · 8 symbols × 3 replays × 10 starts × 5 lengths. [Running sums](../stock-market/stock_market_benchmark.mjs) vs [raw-bar BigInt checks](../stock-market/stock_market_benchmark_cases.mjs). |
| `/labs/?case=B-0001` · Bracket exit bounds | Buy one hypothetical share at ₹1,283.80. The 09:17 bar touches both the ₹1,283.25 stop and ₹1,284.35 target. After two fees, the possible net results span **−₹0.75 to +₹0.35**. OHLC alone cannot choose between them. | [1,200 brackets](studies/bracket/) · 8 symbols × 3 replays × 5 starts × 5 stop distances × 2 targets. [First-touch model](trading_terminal_bracket.mjs) vs [both extreme orders](trading_terminal_bracket_cases.mjs). |
| `/labs/?case=U-0113` · Cash-flow-adjusted return | ₹5,000 enters at 10:54; the ending value exceeds the opening by **3.95%**, but the actual investment gain is **−₹1,048.40**. Time-weighted return **−1.02%** and Modified Dietz **−1.00%** handle the transfer differently. | [1,320 fund paths](../free-demo-account/studies/unitreturn/) · 8 symbols × 3 replays × 11 flow times × 5 signed amounts. [Two sub-periods](../free-demo-account/demo_account_unit_return.mjs) vs [three-price cash reconciliation](../free-demo-account/demo_account_unit_return_cases.mjs). |

### What to do with a reference

1. Open an example from its home desk. Select a witness above the ledger (e.g. **First exit** or **External cash flow**) to focus the row that explains the headline. The plot supports ←/→ to step, Home/End to jump. All timestamps on replay desks are IST; the cash calendar uses day numbers.
2. Change one assumption and press **Compare changes**. The reference stays visible beside the counterfactual. CSV exports the displayed table; **Save study receipt** records that run's named inputs and scores. **Reset** restores the original. None of these actions edits a reference shard or a demo account.
3. Check the saved result locally, without a server. A successful check means the complete receipt reproduces under this model, **not** that its author is authenticated. The CLI does not follow any destination in the file.

```sh
# Source checkout or extracted Tapehouse kit
node projects/trading-terminal/trading_terminal_study_cli.mjs verify examples/U-0113-reference-receipt.json  # kit example
node projects/trading-terminal/trading_terminal_study_cli.mjs receipt B-0001
node projects/trading-terminal/trading_terminal_study_cli.mjs csv C-0182
node tools/projects_tapehouse_studies.mjs check              # all registered labs (7,460 cases in the liquidity edition)
node tools/projects_tapehouse_studies.mjs check unitreturn    # one lab only
```

### Verify the additional 5,000 originals

This delivery starts **after `faefb7da62d8bfe818ce7d2764832402bb1fc5d4`**, the already-published assigned-branch tip observed before work. The previous 2,500-commit delivery and **300 intervening nightly originals are excluded**. No nightly files were changed. The new material consists of **4,980 one-record commits** in 125 shards (including a 20-record final calendar shard), plus **20 implementation, test, integration and handoff commits**. A generated reference is a distinct input and independently checked expected output, not a manually observed financial event.

```sh
start=faefb7da62d8bfe818ce7d2764832402bb1fc5d4
end=$(git log -1 --format=%H --fixed-strings --grep='docs(tapehouse): publish the four-desk liquidity guide and 5000-original handoff')
git rev-list --count "$start..$end"
python3 tools/projects_tapehouse_study_history.py "$start" "$end" --edition liquidity --day 2026-12-06 --complete --expect-originals 5000
```

Run from a clone containing that history. The audit checks actual added JSON lines, distinct inputs, complete shard blobs/hashes, nonempty linear originals, timestamps, and assistant-assistance disclosures. Use `--repo <bare-clone>` to verify an independent fetch. A successful branch push is **not** a `main` landing or evidence of an increase in GitHub's personal contribution index.
