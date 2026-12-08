# P04 · Save the last large voucher

Does reserving the largest face help the next customer while still serving this one? All values are in integer cents, not real currency notes.

**Worked quote: `P04-0423`.** Request 400 cents from the `last-large` drawer under `reserve-large`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 400 | 1 | 0 | 1 |
| 200 | 5 | 2 | 3 |
| 50 | 4 | 0 | 4 |

**ready**. There are 3 exact mixes before the cap and 3 eligible mixes after it. Minimum notes before applying preferences: 1. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 400 --cassette 400:1 --cassette 200:5 --cassette 50:4 --policy reserve-large
python3 -m payout.atm_simulator_payout_lab show P04-0423
python3 -m payout.atm_simulator_payout_lab check P04
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
