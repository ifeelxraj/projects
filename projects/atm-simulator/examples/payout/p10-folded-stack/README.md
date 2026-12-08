# P10 · A three-note postal packet

Which shortest mix is selected when small notes are preferred only to break a tie? All values are in integer cents, not real currency notes.

**Worked quote: `P10-0003`.** Request 140 cents from the `opening` drawer under `fewest-small`. Total note cap: **unlimited**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 90 | 3 | 1 | 2 |
| 70 | 4 | 0 | 4 |
| 50 | 3 | 1 | 2 |
| 30 | 2 | 0 | 2 |

**ready**. There are 2 exact mixes before the cap and 2 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 140 --cassette 90:3 --cassette 70:4 --cassette 50:3 --cassette 30:2 --policy fewest-small
python3 -m payout.atm_simulator_payout_lab show P10-0003
python3 -m payout.atm_simulator_payout_lab check P10
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
