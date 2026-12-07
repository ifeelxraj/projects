# Tapehouse / Finance planner

Compare a baseline cash-flow plan with a cut in monthly flexible spending. Plan for a one-time expense without pretending it repeats. See the first month below a reserve and the first time savings above that reserve can cover a goal; an unreached goal is not month zero. Zero interest, tax, inflation or investment returns are assumed. Planning does not move any funds.

Start with [the exact-paise projection](finance_runway.mjs). `make test demo` runs the boundary checks and prints the fictional 12-month sample ledger in rupees (Node 22.13+).

**Browser:** `make serve` → `/finance/`. Type amounts in INR or drag the spending-cut slider. The adjusted and baseline curves update together; the one-off outlay is highlighted in the ledger. Invalid drafts cannot be saved or exported. Try the included example: the 12-month ending balance is ₹3,79,000 base vs ₹4,51,000 adjusted. Save a plan to your free demo desk or download the CSV without an account. **Use available demo cash** copies an assumption; it never transfers money. A save replaces only this desk's prior plan. Use fictional values on shared hosts.

## Decision fieldbook

Open `/practice/?case=F-0504` for a worked problem, or browse the [6,240 synthetic case records](practice/) in this project. The [four-book guide](../trading-terminal/trading_terminal_fieldbooks.md) explains the coverage, independent validation, CLI, print packets and no-install offline editions.

## Debt payoff bench

Open `/labs/?case=D-0001` from the same server. In the Workshop reference, rate-first retires both loans in 45 months for ₹84,119.04 in interest; balance-first also takes 45 months but costs ₹85,036.61. Balance-first closes the first loan in month 26, one month sooner. Change the monthly surplus to see why interest and time to the first closure are different objectives. **Reset** restores the verified reference; neither the counterfactual nor the CSV export needs an account or saves a debt record.

Browse [840 generated two-loan references](studies/payoff/) or inspect the [repayment rules](finance_payoff.mjs) and the [independent integer checker](finance_payoff_cases.mjs). Run `make tapehouse-studies` from the repository root to reproduce the evidence. Inputs are fictional, not lending terms or a recommendation.

## When does the paycheck actually clear?

Open `/labs/?case=C-0182` in the same server. In this Saturday-start example the first pay is posted Monday (day 3), after the day 2 rent and ₹4,800 one-off. The plan ends the month **positive ₹3,305**, but needs **₹9,740 more opening cash** to cover every daily close. Switch day one to Monday and compare the two references. Compare all [1,260 finite schedules](studies/calendar/) or reproduce them with `node tools/projects_tapehouse_studies.mjs check calendar` from the repository root. Weekends are modelled; holidays, overdrafts and real banking are not.

## Prove a savings installment is enough

Open `/labs/?case=G-0004`: a ₹24,000 tool kit, ₹3,000 opening cash, six months and no final-month deposit. Five installments of **₹4,200** meet the target; five of **₹4,199.99** miss by **₹0.05**. Compare a rising-cost goal or a different monthly yield. Each of the [2,496 reference studies](studies/sinking/) includes an independently checked minimality witness, not just a projected balance.
