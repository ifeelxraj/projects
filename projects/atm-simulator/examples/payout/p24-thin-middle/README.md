# P24 · A nearly empty middle tray

Can two larger and several small faces replace a depleted middle denomination? All values are in integer cents, not real currency notes.

**Worked quote: `P24-0735`.** Request 900 cents from the `middle-short` drawer under `reserve-large`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 650 | 3 | — | 3 |
| 450 | 1 | — | 1 |
| 200 | 5 | — | 5 |

**no-exact-mix**. There are 0 exact mixes before the cap and 0 eligible mixes after it. Minimum notes before applying preferences: no exact mix. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 900 --cassette 650:3 --cassette 450:1 --cassette 200:5 --policy reserve-large
python3 -m payout.atm_simulator_payout_lab show P24-0735
python3 -m payout.atm_simulator_payout_lab check P24
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
