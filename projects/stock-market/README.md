# Tapehouse / Stock market

A reproducible one-minute paper session in eight fictional Indian companies. Three seeded paths: sector rotation, range day and late recovery. No exchange feed, real ticker or forecasting claim. `make test demo` uses Node 22.13+ only. Start reading in [stock_market_tape.mjs](stock_market_tape.mjs): bars, partial buckets, cumulative typical-price VWAP, five-level quotes and the news clock all use the same replay index. A session covers 375 fictional minutes from 09:15 through 15:29 IST; the last print closes trading.

**Browser:** run `make serve` and visit `/stock-market/`. Filter the sector map, search and sort the screener, compare an instrument to the equal-weight Paper 8 reference, and open the selected symbol in the terminal. Stars persist in your demo account. The reference base is each name’s fictional prior close, not a total-return index. Advancing the replay on a funded desk also processes working orders; guest exploration cannot trade.

**Price alerts** belong to one paper desk and session. Arm a threshold beyond the selected name’s current close. A 15-minute jump still records the first eligible one-minute close and its price, even if the price reverses before the jump ends. Alerts do not watch candle wicks, predict prices, send notifications or create orders. Resetting the trading session clears them.

## Decision fieldbook

Open `/practice/?case=M-0001` for a worked problem, or browse the [6,240 synthetic case records](practice/) in this project. The [four-book guide](../trading-terminal/trading_terminal_fieldbooks.md) explains the coverage, independent validation, CLI, print packets and no-install offline editions.

## Portfolio drawdown bench

Open `/labs/?case=P-0001` on the local exchange. The opening rotation basket (10% VYRA, 90% NILA) loses **2.10%** from the 09:16 high to the 10:14 trough; it does **not** regain that peak in its 60-minute observation window. It ends at ₹97,981.20. Peak-to-trough loss is not the same as the −2.02% return from entry. Edit the weights or replay and both the reference and the new metrics stay visible. The displayed chart has a keyboard readout; the 61 closing marks are available in the ledger and CSV.

Read the [marking and drawdown model](stock_market_drawdown.mjs), [independent all-pairs checker](stock_market_drawdown_cases.mjs), or the [840 checked materialised studies](studies/drawdown/). No real prices, brokerage, balancing trades or return predictions. Reproduce with `make tapehouse-studies` from the repository root.

## Volume benchmark

From the market desk, open `/labs/?case=V-0025`. The 90 fictional VYRA closes from 10:49 through 12:18 average **₹1,332.52** when every minute has equal weight, or **₹1,332.29** when weighted by bar volume. Half of 6,87,197 shares have printed by **11:37**. Focus the plot and press Home/End to inspect the first/last mark or use the arrow keys to step through it. These are close-price proxies, not tick-by-tick execution VWAP. Browse the [1,200 windows](studies/benchmark/) and reproduce with `node tools/projects_tapehouse_studies.mjs check benchmark` from the repository root.

## Read a fractional loss tail

At `/labs/?case=R-0053`, the worst 5% of 48 overlapping five-minute VYRA holding windows contains **2.4 observations**, not three whole observations. The average one-share loss in that tail is **₹3.86**; its boundary is **₹3.65**. Choose **Tail boundary** to see the 40% weight on the 11:20 entry. The [2,496 finite samples](studies/tailrisk/) are descriptive, not forecasts of future risk.
