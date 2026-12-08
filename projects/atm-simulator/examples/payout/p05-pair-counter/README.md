# P05 · A pair at the admissions desk

Can two mid-size tickets replace a single large one when the largest row is empty? All values are in integer cents, not real currency notes.

**Worked quote: `P05-0212`.** Request 1200 cents from the `large-empty` drawer under `fewest-small`. Total note cap: **2**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 1200 | 0 | 0 | 0 |
| 600 | 3 | 2 | 1 |
| 200 | 3 | 0 | 3 |

**ready**. There are 2 exact mixes before the cap and 1 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 1200 --cassette 1200:0 --cassette 600:3 --cassette 200:3 --policy fewest-small --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P05-0212
python3 -m payout.atm_simulator_payout_lab check P05
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
