# P09 · The market keeps a change float

Can the teller avoid spending any smallest notes on this payout? All values are in integer cents, not real currency notes.

**Worked quote: `P09-0005`.** Request 850 cents from the `opening` drawer under `reserve-small`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 600 | 3 | 1 | 2 |
| 350 | 2 | 0 | 2 |
| 250 | 4 | 1 | 3 |
| 50 | 4 | 0 | 4 |

**ready**. There are 4 exact mixes before the cap and 4 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 850 --cassette 600:3 --cassette 350:2 --cassette 250:4 --cassette 50:4 --policy reserve-small
python3 -m payout.atm_simulator_payout_lab show P09-0005
python3 -m payout.atm_simulator_payout_lab check P09
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
