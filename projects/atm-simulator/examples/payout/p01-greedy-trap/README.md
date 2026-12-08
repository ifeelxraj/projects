# P01 · Why the biggest note is not always best

Can two medium notes beat a greedy large note and two small ones? All values are in integer cents, not real currency notes.

**Worked quote: `P01-0001`.** Request 600 cents from the `opening` drawer under `fewest-large`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 400 | 2 | 0 | 2 |
| 300 | 3 | 2 | 1 |
| 100 | 4 | 0 | 4 |

**ready**. There are 3 exact mixes before the cap and 3 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 600 --cassette 400:2 --cassette 300:3 --cassette 100:4 --policy fewest-large
python3 -m payout.atm_simulator_payout_lab show P01-0001
python3 -m payout.atm_simulator_payout_lab check P01
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
