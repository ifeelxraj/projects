# P19 · A four-face token book

Can combinations using the very smallest face be avoided after the middle tray runs low? All values are in integer cents, not real currency notes.

**Worked quote: `P19-0733`.** Request 450 cents from the `middle-short` drawer under `reserve-small`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 350 | 2 | 0 | 2 |
| 200 | 1 | 1 | 0 |
| 125 | 3 | 2 | 1 |
| 50 | 4 | 0 | 4 |

**ready**. There are 3 exact mixes before the cap and 3 eligible mixes after it. Minimum notes before applying preferences: 3. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 450 --cassette 350:2 --cassette 200:1 --cassette 125:3 --cassette 50:4 --policy reserve-small
python3 -m payout.atm_simulator_payout_lab show P19-0733
python3 -m payout.atm_simulator_payout_lab check P19
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
