# P20 · A bridge pass with limited change

How much can a single remaining small pass change the choice of mix? All values are in integer cents, not real currency notes.

**Worked quote: `P20-0313`.** Request 230 cents from the `last-small` drawer under `fewest-large`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 170 | 3 | 0 | 3 |
| 100 | 2 | 2 | 0 |
| 30 | 1 | 1 | 0 |

**ready**. There are 1 exact mixes before the cap and 1 eligible mixes after it. Minimum notes before applying preferences: 3. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 230 --cassette 170:3 --cassette 100:2 --cassette 30:1 --policy fewest-large
python3 -m payout.atm_simulator_payout_lab show P20-0313
python3 -m payout.atm_simulator_payout_lab check P20
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
