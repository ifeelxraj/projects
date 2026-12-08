# P14 · No small ferry scrip

Can a night fare be paid from just the two larger denominations? All values are in integer cents, not real currency notes.

**Worked quote: `P14-0106`.** Request 480 cents from the `small-empty` drawer under `fewest-large`. Total note cap: **2**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 300 | 3 | 1 | 2 |
| 180 | 3 | 1 | 2 |
| 80 | 0 | 0 | 0 |

**ready**. There are 1 exact mixes before the cap and 1 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 480 --cassette 300:3 --cassette 180:3 --cassette 80:0 --policy fewest-large --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P14-0106
python3 -m payout.atm_simulator_payout_lab check P14
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
