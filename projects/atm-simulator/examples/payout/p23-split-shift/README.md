# P23 · New stock before the late shift

Does more large stock help a request that must be exact to the last unit? All values are in integer cents, not real currency notes.

**Worked quote: `P23-0625`.** Request 230 cents from the `large-refill` drawer under `fewest-large`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 180 | 4 | 0 | 4 |
| 110 | 3 | 1 | 2 |
| 60 | 4 | 2 | 2 |
| 20 | 3 | 0 | 3 |

**ready**. There are 2 exact mixes before the cap and 2 eligible mixes after it. Minimum notes before applying preferences: 3. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 230 --cassette 180:4 --cassette 110:3 --cassette 60:4 --cassette 20:3 --policy fewest-large
python3 -m payout.atm_simulator_payout_lab show P23-0625
python3 -m payout.atm_simulator_payout_lab check P23
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
