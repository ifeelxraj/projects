# P32 · The closing float handoff

How many exact mixes remain when the last working tray set must respect a small envelope? All values are in integer cents, not real currency notes.

**Worked quote: `P32-0314`.** Request 550 cents from the `last-small` drawer under `fewest-large`. Total note cap: **3**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 375 | 2 | 1 | 1 |
| 250 | 3 | 0 | 3 |
| 150 | 4 | 1 | 3 |
| 25 | 1 | 1 | 0 |

**ready**. There are 2 exact mixes before the cap and 2 eligible mixes after it. Minimum notes before applying preferences: 3. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 550 --cassette 375:2 --cassette 250:3 --cassette 150:4 --cassette 25:1 --policy fewest-large --max-notes 3
python3 -m payout.atm_simulator_payout_lab show P32-0314
python3 -m payout.atm_simulator_payout_lab check P32
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
