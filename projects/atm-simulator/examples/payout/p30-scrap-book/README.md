# P30 · The odd-value scrapbook desk

Does an odd-face mix still serve an even request with the small face closed? All values are in integer cents, not real currency notes.

**Worked quote: `P30-0106`.** Request 180 cents from the `small-empty` drawer under `fewest-large`. Total note cap: **2**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 130 | 2 | 0 | 2 |
| 110 | 4 | 1 | 3 |
| 70 | 2 | 1 | 1 |
| 30 | 0 | 0 | 0 |

**ready**. There are 1 exact mixes before the cap and 1 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 180 --cassette 130:2 --cassette 110:4 --cassette 70:2 --cassette 30:0 --policy fewest-large --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P30-0106
python3 -m payout.atm_simulator_payout_lab check P30
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
