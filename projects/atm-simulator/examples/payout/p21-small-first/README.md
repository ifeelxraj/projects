# P21 · A tie read from the other end

Does preferring small notes among shortest payouts change a symmetric pair? All values are in integer cents, not real currency notes.

**Worked quote: `P21-0004`.** Request 350 cents from the `opening` drawer under `fewest-small`. Total note cap: **2**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 250 | 4 | 1 | 3 |
| 200 | 3 | 0 | 3 |
| 150 | 3 | 0 | 3 |
| 100 | 3 | 1 | 2 |

**ready**. There are 3 exact mixes before the cap and 2 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 350 --cassette 250:4 --cassette 200:3 --cassette 150:3 --cassette 100:3 --policy fewest-small --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P21-0004
python3 -m payout.atm_simulator_payout_lab check P21
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
