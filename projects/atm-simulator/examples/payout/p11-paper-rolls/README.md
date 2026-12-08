# P11 · One note in every tray

Is the exact order possible with one copy of each distinct paper token? All values are in integer cents, not real currency notes.

**Worked quote: `P11-0834`.** Request 400 cents from the `singletons` drawer under `fewest-large`. Total note cap: **3**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 325 | 1 | 1 | 0 |
| 200 | 1 | 0 | 1 |
| 75 | 1 | 1 | 0 |
| 25 | 1 | 0 | 1 |

**ready**. There are 1 exact mixes before the cap and 1 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 400 --cassette 325:1 --cassette 200:1 --cassette 75:1 --cassette 25:1 --policy fewest-large --max-notes 3
python3 -m payout.atm_simulator_payout_lab show P11-0834
python3 -m payout.atm_simulator_payout_lab check P11
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
