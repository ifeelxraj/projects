# P22 · Two crate tags for one shipment

What mix fills the tag order if only one tag from each tray is available? All values are in integer cents, not real currency notes.

**Worked quote: `P22-0834`.** Request 400 cents from the `singletons` drawer under `fewest-large`. Total note cap: **2**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 300 | 1 | 1 | 0 |
| 160 | 1 | 0 | 1 |
| 100 | 1 | 1 | 0 |
| 40 | 1 | 0 | 1 |

**ready**. There are 1 exact mixes before the cap and 1 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 400 --cassette 300:1 --cassette 160:1 --cassette 100:1 --cassette 40:1 --policy fewest-large --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P22-0834
python3 -m payout.atm_simulator_payout_lab check P22
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
