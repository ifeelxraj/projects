# P13 · The lunch-stamp queue

How many ways remain to fill a twelve-unit envelope when the smallest note is scarce? All values are in integer cents, not real currency notes.

**Worked quote: `P13-0318`.** Request 60 cents from the `last-small` drawer under `reserve-small`. Total note cap: **3**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 40 | 3 | 0 | 3 |
| 30 | 4 | 2 | 2 |
| 15 | 4 | 0 | 4 |
| 5 | 1 | 0 | 1 |

**ready**. There are 4 exact mixes before the cap and 3 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 60 --cassette 40:3 --cassette 30:4 --cassette 15:4 --cassette 5:1 --policy reserve-small --max-notes 3
python3 -m payout.atm_simulator_payout_lab show P13-0318
python3 -m payout.atm_simulator_payout_lab check P13
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
