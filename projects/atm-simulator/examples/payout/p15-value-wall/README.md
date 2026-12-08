# P15 · The greatest common factor is not enough

All faces are multiples of two; does that make every even request possible? All values are in integer cents, not real currency notes.

**Worked quote: `P15-0001`.** Request 400 cents from the `opening` drawer under `fewest-large`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 700 | 3 | — | 3 |
| 500 | 3 | — | 3 |
| 300 | 4 | — | 4 |

**no-exact-mix**. There are 0 exact mixes before the cap and 0 eligible mixes after it. Minimum notes before applying preferences: no exact mix. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 400 --cassette 700:3 --cassette 500:3 --cassette 300:4 --policy fewest-large
python3 -m payout.atm_simulator_payout_lab show P15-0001
python3 -m payout.atm_simulator_payout_lab check P15
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
