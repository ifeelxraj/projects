# P26 · A closed school-fair till

Can one example of each prize voucher meet an order that names no specific face? All values are in integer cents, not real currency notes.

**Worked quote: `P26-0834`.** Request 160 cents from the `singletons` drawer under `fewest-large`. Total note cap: **2**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 110 | 1 | 1 | 0 |
| 90 | 1 | 0 | 1 |
| 50 | 1 | 1 | 0 |
| 10 | 1 | 0 | 1 |

**ready**. There are 1 exact mixes before the cap and 1 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 160 --cassette 110:1 --cassette 90:1 --cassette 50:1 --cassette 10:1 --policy fewest-large --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P26-0834
python3 -m payout.atm_simulator_payout_lab check P26
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
