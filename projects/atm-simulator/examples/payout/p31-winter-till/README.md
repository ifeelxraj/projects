# P31 · After a winter top-up

What inventory is actually left, including unopened small notes, after a larger refill? All values are in integer cents, not real currency notes.

**Worked quote: `P31-0629`.** Request 480 cents from the `large-refill` drawer under `reserve-small`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 400 | 4 | 0 | 4 |
| 240 | 3 | 2 | 1 |
| 100 | 5 | 0 | 5 |
| 40 | 4 | 0 | 4 |

**ready**. There are 4 exact mixes before the cap and 4 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 480 --cassette 400:4 --cassette 240:3 --cassette 100:5 --cassette 40:4 --policy reserve-small
python3 -m payout.atm_simulator_payout_lab show P31-0629
python3 -m payout.atm_simulator_payout_lab check P31
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
