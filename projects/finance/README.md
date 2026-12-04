# Tapehouse / Finance planner

Compare a baseline cash-flow plan with a cut in monthly flexible spending. Plan for a one-time expense without pretending it repeats. See the first month below a reserve and the first time savings above that reserve can cover a goal; an unreached goal is not month zero. Zero interest, tax, inflation or investment returns are assumed. Planning does not move any funds.

Start with [the exact-paise projection](finance_runway.mjs). `make test demo` runs the boundary checks and prints the fictional 12-month sample ledger in rupees (Node 22.13+).

**Browser:** `make serve` → `/finance/`. Type amounts in INR or drag the spending-cut slider. The adjusted and baseline curves update together; the one-off outlay is highlighted in the ledger. Invalid drafts cannot be saved or exported. Try the included example: the 12-month ending balance is ₹3,79,000 base vs ₹4,51,000 adjusted. Save a plan to your free demo desk or download the CSV without an account. **Use available demo cash** copies an assumption; it never transfers money. A save replaces only this desk's prior plan. Use fictional values on shared hosts.

## Decision fieldbook

Open `/practice/?case=F-0504` for a worked problem, or browse the [6,240 synthetic case records](practice/) in this project. The [four-book guide](../trading-terminal/trading_terminal_fieldbooks.md) explains the coverage, independent validation, CLI, print packets and no-install offline editions.
