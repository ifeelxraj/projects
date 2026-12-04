# Tapehouse / Stock market

A reproducible one-minute paper session in eight fictional Indian companies. Three seeded paths: sector rotation, range day and late recovery. No exchange feed, real ticker or forecasting claim. `make test demo` uses Node 22.13+ only. Start reading in [stock_market_tape.mjs](stock_market_tape.mjs): bars, partial buckets, cumulative typical-price VWAP, five-level quotes and the news clock all use the same replay index. A session covers 375 fictional minutes from 09:15 through 15:29 IST; the last print closes trading.

**Browser:** run `make serve` and visit `/stock-market/`. Filter the sector map, search and sort the screener, compare an instrument to the equal-weight Paper 8 reference, and open the selected symbol in the terminal. Stars persist in your demo account. The reference base is each name’s fictional prior close, not a total-return index. Advancing the replay on a funded desk also processes working orders; guest exploration cannot trade.

**Price alerts** belong to one paper desk and session. Arm a threshold beyond the selected name’s current close. A 15-minute jump still records the first eligible one-minute close and its price, even if the price reverses before the jump ends. Alerts do not watch candle wicks, predict prices, send notifications or create orders. Resetting the trading session clears them.

## Decision fieldbook

Open `/practice/?case=M-0001` for a worked problem, or browse the [6,240 synthetic case records](practice/) in this project. The [four-book guide](../trading-terminal/trading_terminal_fieldbooks.md) explains the coverage, independent validation, CLI, print packets and no-install offline editions.
