# Tapehouse / Free demo account

A persistent practice desk, not a brokerage account. No email, phone, KYC, deposit, subscription or real payment. An alias labels the desk. A randomly generated private access key grants access on this installation; its SHA-256 digest, not the raw key, is kept in SQLite. Anyone with the key controls this simulation. Keep it private; there is no identity verification or email recovery. Do not enter a real password or financial detail. Storage lifetime depends on the host's database.

`make test demo` (Node 22.13+). Start reading in [the SQLite store](demo_account_store.mjs). Optimistic revisions and bounded idempotency receipts sit inside the same transaction as each mutation. The command-line example does not log its generated key.

**Browser:** `make serve` → `/free-demo-account/`. Choose **Create free account**, an invented alias and scenario. The default key lives in this tab's session storage; **Remember on this browser** opts into local storage. Reveal the key deliberately on the Account page to reconnect elsewhere on the same server. Signing out removes the browser's key, not the account. A typed `RESET` starts a new trading session without touching the saved finance plan or watchlist. The journal CSV is generated from confirmed fills, including simulated fees and realised P&L.
