# P08 · A one-cassette refill

After the smallest cassette is refilled, how many mixes serve the same request? All values are in integer cents, not real currency notes.

**Worked quote: `P08-0527`.** Request 120 cents from the `small-refill` drawer under `reserve-large`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 140 | 3 | 0 | 3 |
| 80 | 4 | 1 | 3 |
| 20 | 4 | 2 | 2 |

**ready**. There are 1 exact mixes before the cap and 1 eligible mixes after it. Minimum notes before applying preferences: 3. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 120 --cassette 140:3 --cassette 80:4 --cassette 20:4 --policy reserve-large
python3 -m payout.atm_simulator_payout_lab show P08-0527
python3 -m payout.atm_simulator_payout_lab check P08
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
