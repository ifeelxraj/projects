# P07 · Three slots in the shuttle envelope

Which exact fares fail only because an envelope has a note limit? All values are in integer cents, not real currency notes.

**Worked quote: `P07-0002`.** Request 400 cents from the `opening` drawer under `fewest-large`. Total note cap: **3**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 550 | 4 | — | 4 |
| 250 | 3 | — | 3 |
| 100 | 5 | — | 5 |

**note-limit**. There are 1 exact mixes before the cap and 0 eligible mixes after it. Minimum notes before applying preferences: 4. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 400 --cassette 550:4 --cassette 250:3 --cassette 100:5 --policy fewest-large --max-notes 3
python3 -m payout.atm_simulator_payout_lab show P07-0002
python3 -m payout.atm_simulator_payout_lab check P07
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
