# Tapehouse / Free demo account

A persistent practice desk, not a brokerage account. No email, phone, KYC, deposit, subscription or real payment. An alias labels the desk. A randomly generated private access key grants access on this installation; its SHA-256 digest, not the raw key, is kept in SQLite. Anyone with the key controls this simulation. Keep it private; there is no identity verification or email recovery. Do not enter a real password or financial detail. Storage lifetime depends on the host's database.

`make test demo` (Node 22.13+). Start reading in [the SQLite store](demo_account_store.mjs). Optimistic revisions and bounded idempotency receipts sit inside the same transaction as each mutation. The command-line example does not log its generated key.

**Browser:** `make serve` → `/free-demo-account/`. Choose **Create free account**, an invented alias and scenario. The default key lives in this tab's session storage; **Remember on this browser** opts into local storage. Reveal the key deliberately on the Account page to reconnect elsewhere on the same server. Signing out removes the browser's key, not the account. A typed `RESET` starts a new trading session without touching the saved finance plan or watchlist. The journal CSV is generated from confirmed fills, including simulated fees and realised P&L.

**Why did I gain or lose?** The execution debrief reconciles movement at minute closes − cost of crossing the displayed book − fees = net marked P&L. Drawdown is the largest rupee decline from an earlier peak among the recorded minute marks, not intrabar extremes. Three practice checks cite actual order or fill IDs; there is no score for trading volume or profit. Example: from a fresh **Sector rotation** desk, buy 10 VYRA at 10:49, step five minutes, and sell all 10. A ₹1.50 adverse move, ₹3.00 in execution cost and ₹2.00 in fees leave **−₹6.50**. None of these values is a real quote.

## Decision fieldbook

Open `/practice/?case=A-0002` for a worked problem, or browse the [6,240 synthetic case records](practice/) in this project. The [four-book guide](../trading-terminal/trading_terminal_fieldbooks.md) explains the coverage, independent validation, CLI, print packets and no-install offline editions.

## Practice attribution without an account

The **Open execution lab** link opens `/labs/?case=E-0050` without using account cash, portfolio, fills or keys. The lab compares two hypothetical execution schedules against a common arrival benchmark; the account's actual debrief still uses its own confirmed fills. Read the [signed shortfall calculation](demo_account_shortfall.mjs) or [walk through the four cost components](../trading-terminal/trading_terminal_scenario_room.md#reconcile-one-order-yourself).
