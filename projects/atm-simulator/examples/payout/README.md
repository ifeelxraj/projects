# Cash drawer workbook

Can this drawer make the exact amount with the notes it actually has? Start with a worked quote below. Cassettes contain **fictional notes** denominated in integer cents. A payout is a vector of note counts in descending face order, never an ordered sequence or a bank transfer.

- `fewest-large` and `fewest-small` minimize note count, then prefer larger or smaller faces on a tie. `reserve-small` and `reserve-large` minimize use of the named extreme face first, then minimize count, then prefer larger notes. The whole-payout note cap is applied **before** comparing objectives.
- `short-stock` means the drawer lacks total value. `no-exact-mix` means it has enough value but cannot assemble the exact amount. `note-limit` means exact mixes exist but all exceed the cap. None consumes stock. Even `ready` is a hypothetical quote.
- The production solver joins two partial-inventory tables. An independent reference enumerates entire note vectors and eliminates candidates in objective order. Both must agree on every field before stored bytes pass `python3 -m payout.atm_simulator_payout_lab check` (from `projects/atm-simulator`).

| Drawer | Worked quote | Ready | No exact mix | Note limit | Short stock |
| --- | --- | ---: | ---: | ---: | ---: |
| [P01 · Why the biggest note is not always best](p01-greedy-trap/) | `P01-0001` | 412 | 328 | 44 | 152 |
| [P02 · Two short mixes at a ticket window](p02-tie-window/) | `P02-0001` | 404 | 312 | 68 | 152 |
| [P03 · The closed small-note cassette](p03-closed-small/) | `P03-0105` | 452 | 304 | 28 | 152 |
| [P04 · Save the last large voucher](p04-last-large/) | `P04-0423` | 428 | 328 | 28 | 152 |
| [P05 · A pair at the admissions desk](p05-pair-counter/) | `P05-0212` | 392 | 328 | 64 | 152 |
| [P06 · A gap in an otherwise funded till](p06-quarter-gap/) | `P06-0005` | 328 | 400 | 64 | 144 |
| [P07 · Three slots in the shuttle envelope](p07-shuttle-cap/) | `P07-0002` | 432 | 288 | 64 | 152 |
| [P08 · A one-cassette refill](p08-kiosk-refill/) | `P08-0527` | 412 | 352 | 28 | 144 |
| [P09 · The market keeps a change float](p09-market-fives/) | `P09-0005` | 496 | 256 | 32 | 152 |
| [P10 · A three-note postal packet](p10-folded-stack/) | `P10-0003` | 440 | 320 | 32 | 144 |
| [P11 · One note in every tray](p11-paper-rolls/) | `P11-0834` | 432 | 312 | 40 | 152 |
| [P12 · A stock exchange between desks](p12-desk-exchange/) | `P12-0729` | 380 | 336 | 68 | 152 |
| [P13 · The lunch-stamp queue](p13-lunch-stamp/) | `P13-0318` | 448 | 312 | 32 | 144 |
| [P14 · No small ferry scrip](p14-night-ferry/) | `P14-0106` | 368 | 360 | 56 | 152 |
| [P15 · The greatest common factor is not enough](p15-value-wall/) | `P15-0001` | 364 | 392 | 28 | 152 |
| [P16 · Two sizes of parcel change](p16-parcel-lane/) | `P16-0008` | 384 | 312 | 80 | 160 |
| [P17 · A small museum float](p17-museum-shift/) | `P17-0003` | 512 | 240 | 32 | 152 |
| [P18 · The rain-check booth](p18-rain-check/) | `P18-0210` | 396 | 368 | 28 | 144 |
| [P19 · A four-face token book](p19-token-book/) | `P19-0733` | 428 | 320 | 36 | 152 |
| [P20 · A bridge pass with limited change](p20-bridge-stand/) | `P20-0313` | 400 | 360 | 24 | 152 |
| [P21 · A tie read from the other end](p21-small-first/) | `P21-0004` | 408 | 312 | 64 | 152 |
| [P22 · Two crate tags for one shipment](p22-crate-tags/) | `P22-0834` | 452 | 256 | 76 | 152 |
| [P23 · New stock before the late shift](p23-split-shift/) | `P23-0625` | 484 | 272 | 28 | 152 |
| [P24 · A nearly empty middle tray](p24-thin-middle/) | `P24-0735` | 420 | 336 | 28 | 152 |
| [P25 · Same reasoning with tiny cent values](p25-scale-room/) | `P25-0006` | 488 | 192 | 104 | 152 |
| [P26 · A closed school-fair till](p26-school-fair/) | `P26-0834` | 452 | 256 | 76 | 152 |
| [P27 · A nondecimal stamp ladder](p27-stamp-ladder/) | `P27-0004` | 404 | 312 | 68 | 152 |
| [P28 · The two-note bus sleeve](p28-bus-sleeve/) | `P28-0210` | 388 | 320 | 76 | 152 |
| [P29 · Reserve one side of a balanced counter](p29-balanced-counter/) | `P29-0423` | 440 | 312 | 32 | 152 |
| [P30 · The odd-value scrapbook desk](p30-scrap-book/) | `P30-0106` | 456 | 256 | 72 | 152 |
| [P31 · After a winter top-up](p31-winter-till/) | `P31-0629` | 436 | 320 | 28 | 152 |
| [P32 · The closing float handoff](p32-closing-float/) | `P32-0314` | 504 | 248 | 32 | 152 |
