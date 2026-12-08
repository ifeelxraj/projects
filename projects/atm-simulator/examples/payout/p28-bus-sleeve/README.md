# P28 · The two-note bus sleeve

Is there enough cash but no permitted two-note mix after the large stack runs out? All values are in integer cents, not real currency notes.

**Worked quote: `P28-0210`.** Request 650 cents from the `large-empty` drawer under `fewest-large`. Total note cap: **2**.

| Face (cents) | Available | Selected | Left |
| ---: | ---: | ---: | ---: |
| 600 | 0 | — | 0 |
| 250 | 4 | — | 4 |
| 150 | 3 | — | 3 |
| 50 | 4 | — | 4 |

**note-limit**. There are 4 exact mixes before the cap and 0 eligible mixes after it. Minimum notes before applying preferences: 3. A refusal does not consume notes.

From `projects/atm-simulator`:

```sh
./atm-simulator-payout 650 --cassette 600:0 --cassette 250:4 --cassette 150:3 --cassette 50:4 --policy fewest-large --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P28-0210
python3 -m payout.atm_simulator_payout_lab check P28
```

The [fictional drawer](atm-simulator-drawer.json) supplies 13 requests × 9 stock states × 4 policies × 2 caps. Each fixture records exact and eligible mix counts, the shortest possible length, the chosen mix and remaining stock. [Workbook index](../).
