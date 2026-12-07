# Tapehouse · four questions to ask of a number

A deposit that looks sufficient can miss its goal. An average loss can hide a fractional observation. A profitable mark may have no buyer for the whole position. A realised loss need not mean a loss on the portfolio. These four read-only experiments use fictional prices and cash flows, never a personal account.

From the checkout, start `node projects/trading-terminal/trading_terminal_server.mjs` (Node 22.13 or newer). In the extracted **Tapehouse-paper-exchange** kit, use `node start-tapehouse.mjs`. Open the printed local address and append the path below, or follow the worked example on its home desk.

| Start here | Check the evidence | Try one change |
| --- | --- | --- |
| `/labs/?case=G-0004` · Goal funding | Start with ₹3,000. Skip the last of six months. Five installments of **₹4,200** fund a ₹24,000 goal exactly. Five installments of ₹4,199.99 leave **₹0.05 missing**. The skipped row shows a zero deposit, not missing data. | Remove the deposit holiday and compare: six installments of ₹3,500 suffice. |
| `/labs/?case=R-0053` · Historical loss tail | Five percent of 48 overlapping five-minute windows is **2.4 observations**. Count the two worst in full and the next at 40%. The weighted mean one-share loss is **₹3.86**. Select **Tail boundary**: the 11:20 IST entry contributes 40% of its ₹3.65 loss to the numerator. | Set the tail to 25%. Twelve complete observations now contribute; the replay has not changed. This describes the sample, not tomorrow's loss odds. |
| `/labs/?case=X-0016` · Executable break-even | Request 950 shares; the asks fill **660**. At 09:28 the close marks them **+₹141**, but the visible bids can buy only **635**. Full-position exit P&L is **unavailable**. At 09:29 all 660 could be sold for a **₹437.25 net gain**. | Request 25 shares instead; all 30 snapshots have enough depth. Or open `X-0136`: none of its 30 snapshots can buy the entire position. Gaps are not zero returns. |
| `/labs/?case=L-0129` · Lot accounting | **Reconcile totals** at 10:34. Oldest first: −₹15.50 realised + ₹31.65 open. Newest first: ₹9.20 + ₹6.95. Pooled: −₹3.90 + ₹20.05. Same five trades, same 12 remaining shares, same **₹16.15 total marked gain**. | Choose **End flat**. After all shares are sold, open gains vanish and total realised gain agrees across policies. These are illustrative rules, not tax guidance. |

**How to read an edit:** select **Compare changes**. The original and new metrics appear together. The chart and ledger describe the displayed run. Arrow keys step through the chart; evidence buttons focus the relevant ledger row. CSV exports that ledger. A saved JSON receipt reproduces the run, not the identity of its creator. **Reset** restores the unchanged reference; an edit never places a trade or schedules a deposit.

### Coverage and independent checks

Each family has 2,496 generated references in 63 shards (62 × 40 rows plus 16). Inputs are unique within a family. These are regression cases, **not** 9,984 independent real-world observations.

| Records | Grid | Model vs. checker |
| --- | --- | --- |
| [Goal funding](../finance/studies/sinking/) | 6 goals × 13 terms × 8 yields × 4 deposit schedules | [Search whole-paisa installments](../finance/finance_sinking_fund.mjs); [work backward from the final target](../finance/finance_sinking_fund_cases.mjs) to prove minimality, including monthly rounding. |
| [Loss tails](../stock-market/studies/tailrisk/) | 8 symbols × 3 sessions × 13 starts × 2 holding periods × 4 tails | [Rank signed close-to-close losses](../stock-market/stock_market_tail_risk.mjs); [check the cutoff with a histogram and the mean using excess loss](../stock-market/stock_market_tail_risk_cases.mjs). Earlier entries break ties. |
| [Executable exits](studies/exitdepth/) | 8 symbols × 3 sessions × 13 starts × 8 sizes | [Sweep the visible book with fees](trading_terminal_exit_depth.mjs); [integrate quantity over bid and ask capacity breakpoints](trading_terminal_exit_depth_cases.mjs). Each exit is a fresh hypothetical snapshot, not another sale from the same inventory. |
| [Lot relief](../free-demo-account/studies/lotrelief/) | 8 symbols × 3 sessions × 13 starts × 8 trade schedules | [Allocate sale costs by lot or pooled basis](../free-demo-account/demo_account_lot_relief.mjs); [track shares individually and reconcile remaining cost to cash](../free-demo-account/demo_account_lot_relief_cases.mjs). Pooled partial sales retain fractional-paisa rounding in the remaining basis. |

```sh
node tools/projects_tapehouse_studies.mjs check            # all 11 labs, 17,444 cases in this edition
node tools/projects_tapehouse_studies.mjs check exitdepth  # just these 2,496
node projects/trading-terminal/trading_terminal_study_cli.mjs csv X-0016
# In the extracted kit: reproduce the edited, end-flat statement without a running server.
node projects/trading-terminal/trading_terminal_study_cli.mjs verify examples/L-0129-end-flat-receipt.json
```

### Audit the 10,000 additional commits

The exclusive start is `45f85cf6bde5213b13ccb547bd989472ea46a60c`. It already contains the prior 5,000-original delivery and 200 intervening nightly commits; neither counts here. In a full clone containing the research branch:

```sh
start=45f85cf6bde5213b13ccb547bd989472ea46a60c
end=$(git log --all -1 --format=%H --fixed-strings --grep='docs(tapehouse): publish the research guide and 10000-original handoff')
git rev-list --count "$start..$end"
python3 tools/projects_tapehouse_study_history.py "$start" "$end" --edition research --day 2026-12-07 --complete --expect-originals 10000
```

The audit checks the changed JSON lines, final shard bytes, distinct inputs, bylines, disclosures, UTC timestamps, and the nonempty parent chain. Expect **9,984 one-record commits + 16 implementation, integration, test and documentation commits**, with no merges. Add `--repo PATH` to audit a separate bare clone. This proves branch history, not a merge to `main` or a GitHub profile-credit count.

Earlier editions: [original scenario room](trading_terminal_scenario_room.md) · [liquidity and return labs](trading_terminal_liquidity_guide.md).
