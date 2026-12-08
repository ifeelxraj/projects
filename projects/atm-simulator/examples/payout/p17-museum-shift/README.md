# P17 · A small museum float

How much of a limited opening stock remains after choosing an exact museum voucher mix? All values are in integer cents, not real currency notes.

**Worked quote: `P17-0003`.** Request 525 cents from the `opening` drawer under `fewest-small`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 275 | 2 | 1 | 1 |
| 175 | 3 | 1 | 2 |
| 75 | 4 | 1 | 3 |
| 25 | 5 | 0 | 5 |

**ready**. There are 9 exact mixes before the cap and 9 eligible mixes after it. Minimum notes before applying preferences: 3. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 525 --cassette 275:2 --cassette 175:3 --cassette 75:4 --cassette 25:5 --policy fewest-small
python3 -m payout.atm_simulator_payout_lab show P17-0003
python3 -m payout.atm_simulator_payout_lab check P17
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
