# P12 · A stock exchange between desks

Can losing a middle note force a different mix without changing the amount? All values are in integer cents, not real currency notes.

**Worked quote: `P12-0729`.** Request 1200 cents from the `middle-short` drawer under `fewest-large`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 1000 | 2 | 1 | 1 |
| 600 | 1 | 0 | 1 |
| 400 | 3 | 0 | 3 |
| 100 | 4 | 2 | 2 |

**ready**. There are 4 exact mixes before the cap and 4 eligible mixes after it. Minimum notes before applying preferences: 3. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 1200 --cassette 1000:2 --cassette 600:1 --cassette 400:3 --cassette 100:4 --policy fewest-large
python3 -m payout.atm_simulator_payout_lab show P12-0729
python3 -m payout.atm_simulator_payout_lab check P12
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
