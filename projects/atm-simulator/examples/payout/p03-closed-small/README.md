# P03 · The closed small-note cassette

If the small cassette goes offline, is there still an exact payout for a short fare? All values are in integer cents, not real currency notes.

**Worked quote: `P03-0105`.** Request 200 cents from the `small-empty` drawer under `fewest-large`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 225 | 3 | — | 3 |
| 150 | 2 | — | 2 |
| 50 | 0 | — | 0 |

**no-exact-mix**. There are 0 exact mixes before the cap and 0 eligible mixes after it. Minimum notes before applying preferences: no exact mix. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 200 --cassette 225:3 --cassette 150:2 --cassette 50:0 --policy fewest-large
python3 -m payout.atm_simulator_payout_lab show P03-0105
python3 -m payout.atm_simulator_payout_lab check P03
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
