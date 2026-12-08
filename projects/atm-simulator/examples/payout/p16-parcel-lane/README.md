# P16 · Two sizes of parcel change

When conserving large notes, can a two-note envelope rule force their use? All values are in integer cents, not real currency notes.

**Worked quote: `P16-0008`.** Request 800 cents from the `opening` drawer under `reserve-large`. Total note cap: **2**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 400 | 4 | 2 | 2 |
| 200 | 3 | 0 | 3 |
| 80 | 4 | 0 | 4 |
| 40 | 3 | 0 | 3 |

**ready**. There are 8 exact mixes before the cap and 1 eligible mixes after it. Minimum notes before applying preferences: 2. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 800 --cassette 400:4 --cassette 200:3 --cassette 80:4 --cassette 40:3 --policy reserve-large --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P16-0008
python3 -m payout.atm_simulator_payout_lab check P16
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
