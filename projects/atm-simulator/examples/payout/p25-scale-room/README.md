# P25 · Same reasoning with tiny cent values

Are denomination and inventory kept separate even when a face is only a few cents? All values are in integer cents, not real currency notes.

**Worked quote: `P25-0006`.** Request 26 cents from the `opening` drawer under `reserve-small`. Total note cap: **2**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 19 | 3 | 1 | 2 |
| 12 | 3 | 0 | 3 |
| 7 | 3 | 1 | 2 |
| 2 | 6 | 0 | 6 |

**ready**. There are 4 exact mixes before the cap and 1 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 26 --cassette 19:3 --cassette 12:3 --cassette 7:3 --cassette 2:6 --policy reserve-small --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P25-0006
python3 -m payout.atm_simulator_payout_lab check P25
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
