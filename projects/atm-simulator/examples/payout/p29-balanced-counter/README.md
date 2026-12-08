# P29 · Reserve one side of a balanced counter

Which mix is picked if the largest note is protected by preference, not a hard rule? All values are in integer cents, not real currency notes.

**Worked quote: `P29-0423`.** Request 400 cents from the `last-large` drawer under `reserve-large`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 400 | 1 | 0 | 1 |
| 200 | 3 | 2 | 1 |
| 150 | 4 | 0 | 4 |
| 50 | 3 | 0 | 3 |

**ready**. There are 4 exact mixes before the cap and 4 eligible mixes after it. Minimum notes before applying preferences: 1. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 400 --cassette 400:1 --cassette 200:3 --cassette 150:4 --cassette 50:3 --policy reserve-large
python3 -m payout.atm_simulator_payout_lab show P29-0423
python3 -m payout.atm_simulator_payout_lab check P29
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
