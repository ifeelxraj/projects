# Tapehouse / Stock market

A reproducible one-minute paper session in eight fictional Indian companies. Three seeded paths: sector rotation, range day and late recovery. No exchange feed, real ticker or forecasting claim. `make test demo` uses Node 22.13+ only. Start reading in [stock_market_tape.mjs](stock_market_tape.mjs): bars, partial buckets, cumulative typical-price VWAP, five-level quotes and the news clock all use the same replay index. A session covers 375 fictional minutes from 09:15 through 15:29 IST; the last print closes trading.
