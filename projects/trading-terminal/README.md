# Tapehouse / Trading terminal

A cash-only simulated INR exchange. Start reading in [the matcher and ledger](trading_terminal_exchange.mjs). `make test demo` exercises the engine with Node 22.13+. All companies, quotations, liquidity and news are invented. No live market feed, broker execution, leverage, shorting or real funds. This is practice software, not investment advice.

Orders execute against five finite displayed levels. Market orders cancel any unfilled remainder; DAY limits can fill, rest, be cancelled or expire. Each next minute replenishes the ladder, then working orders match by price and time. Fills use executable prices, not candle highs or lows. A buy limit reserves its maximum cost plus a fictional ₹0.10 fee per share; a sell reserves shares. Cash is integer paise, purchase fees are included in cost basis, and a final sale releases any rounding remainder. The book is a synthetic liquidity source, not a market between different users.

`make audit` drives 100 reproducible order-flow sessions across all three scenarios. An independent BigInt ledger verifies every accepted fill, per-price/minute finite depth, cash, paid fees, realised/unrealised P&L and reserved buying power or shares. Rejected operations must leave the **whole** session unchanged. These are simulated test actions, not commits, market observations or user accounts.
