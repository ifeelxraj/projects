# P27 · A nondecimal stamp ladder

Can a middle pair meet a request that would otherwise need several tiny stamps? All values are in integer cents, not real currency notes.

**Worked quote: `P27-0004`.** Request 250 cents from the `opening` drawer under `fewest-small`. Total note cap: **2**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 225 | 3 | 1 | 2 |
| 125 | 3 | 0 | 3 |
| 25 | 6 | 1 | 5 |

**ready**. There are 3 exact mixes before the cap and 2 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 250 --cassette 225:3 --cassette 125:3 --cassette 25:6 --policy fewest-small --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P27-0004
python3 -m payout.atm_simulator_payout_lab check P27
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
