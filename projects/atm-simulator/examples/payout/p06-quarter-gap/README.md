# P06 · A gap in an otherwise funded till

Does having enough total value guarantee that nine quarter-units can be formed? All values are in integer cents, not real currency notes.

**Worked quote: `P06-0005`.** Request 225 cents from the `opening` drawer under `reserve-small`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 250 | 3 | — | 3 |
| 175 | 3 | — | 3 |
| 100 | 2 | — | 2 |

**no-exact-mix**. There are 0 exact mixes before the cap and 0 eligible mixes after it. Minimum notes before applying preferences: no exact mix. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 225 --cassette 250:3 --cassette 175:3 --cassette 100:2 --policy reserve-small
python3 -m payout.atm_simulator_payout_lab show P06-0005
python3 -m payout.atm_simulator_payout_lab check P06
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
