# P18 · The rain-check booth

What happens to a rain-check request when all high-value vouchers have already gone? All values are in integer cents, not real currency notes.

**Worked quote: `P18-0210`.** Request 800 cents from the `large-empty` drawer under `fewest-large`. Total note cap: **3**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 800 | 0 | — | 0 |
| 350 | 3 | — | 3 |
| 200 | 2 | — | 2 |

**no-exact-mix**. There are 0 exact mixes before the cap and 0 eligible mixes after it. Minimum notes before applying preferences: no exact mix. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 800 --cassette 800:0 --cassette 350:3 --cassette 200:2 --policy fewest-large --max-notes 3
python3 -m payout.atm_simulator_payout_lab show P18-0210
python3 -m payout.atm_simulator_payout_lab check P18
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
