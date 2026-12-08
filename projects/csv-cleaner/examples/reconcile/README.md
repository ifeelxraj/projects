# CSV reconciliation workbook

Each chapter starts with a small, handwritten, fictional export. The checker materializes **two actual delimited tables**, reads them with the production comparison engine, and compares every normalized key, residual cell tuple and multiplicity to an independent sorted-list oracle working on the logical source rows. Records are generated regression cases, not observed customer data.

```sh
# from projects/csv-cleaner
python3 -m csvclean.csv_cleaner_compare_lab list
python3 -m csvclean.csv_cleaner_compare_lab show C01-0709
python3 -m csvclean.csv_cleaner_compare_lab check C01   # omit chapter to check all published cases
```

**Reading a case.** `before_only` and `after_only` are occurrence counts, not the number of keys and not a proposed edit script. First cancel identical copies within each key. A residual on just one side is a surplus. One unmatched row on each side can be compared directly; multiple residuals stay **unpaired**. The digest covers all groups including equal ones. Equality applies to the selected fields and policy only.

- **Edit:** retain, omit, repeat, revise, rekey, move a secondary identifier, change key/value spelling or padding, swap or restate two payloads, clear a note, change a unit, or add an ID.
- **Delivery:** straightforward snapshot; a reordered resend with an extra occurrence; an archive with a carried row; or overlapping extracts with repeated lines. The files also use different delimiters and header orders. No guessed dialects.
- **View:** `headline` compares just the main value under the first key. `ledger` includes every other column. `line` uses two key components and two value fields. `annotated` includes the final note as well.
- **Policy:** literal text; trimmed keys and values; NFC Unicode case-folded, trimmed keys only; or folded keys and values. No automatic parsing of numbers, units or dates.

| Chapter | Worked case | Queries | Equal under chosen settings |
| --- | --- | ---: | ---: |
| [C01 · Three copies on a receiving slip](c01-receiving-slip/) | `C01-0709` | 960 | 84 |
| [C02 · One ticket, two storage bins](c02-bin-transfer/) | `C02-0649` | 960 | 84 |
| [C03 · A café label in two Unicode forms](c03-cafe-accents/) | `C03-0463` | 960 | 84 |
| [C04 · What the signed note adds](c04-repair-docket/) | `C04-0781` | 960 | 84 |
| [C05 · Number-looking IDs are text](c05-padded-tokens/) | `C05-0453` | 960 | 76 |
| [C06 · Versioned components](c06-parts-revision/) | `C06-0205` | 960 | 84 |
| [C07 · A delimiter inside a composite key](c07-joined-keys/) | `C07-0329` | 960 | 84 |
| [C08 · Whitespace at shift handover](c08-shift-whitespace/) | `C08-0394` | 960 | 84 |
| [C09 · Re-exported permit columns](c09-permit-columns/) | `C09-0029` | 960 | 84 |
| [C10 · Embedded physical newlines](c10-folded-notes/) | `C10-0813` | 960 | 84 |
| [C11 · A bundle headline hides a swap](c11-bundle-summary/) | `C11-0641` | 960 | 84 |
| [C12 · The row the archive still carries](c12-archive-carry/) | `C12-0933` | 960 | 84 |
| [C13 · Dispatch and return on one reference](c13-returns-ledger/) | `C13-0757` | 960 | 84 |
| [C14 · Partial deliveries and retries](c14-partial-consignment/) | `C14-0157` | 960 | 84 |
| [C15 · Reissued stationery invoice](c15-invoice-reissue/) | `C15-0861` | 960 | 84 |
| [C16 · Signed quantities are not rounded](c16-signed-adjustments/) | `C16-0592` | 960 | 80 |
| [C17 · When two street codes fold together](c17-casefold-street/) | `C17-0511` | 960 | 84 |
| [C18 · Date-like labels in a register](c18-calendar-text/) | `C18-0455` | 960 | 72 |
| [C19 · A duplicate that is a second edition](c19-edition-runs/) | `C19-0121` | 960 | 84 |
| [C20 · Names with spaces and accents](c20-named-headers/) | `C20-0233` | 960 | 84 |
| [C21 · A shelf card belongs to multiple copies](c21-library-copies/) | `C21-0077` | 960 | 84 |
| [C22 · A booking and a waitlist entry](c22-room-reservations/) | `C22-0381` | 960 | 88 |
| [C23 · Quoted labels on an audio cue sheet](c23-cue-sheets/) | `C23-0301` | 960 | 84 |
| [C24 · Bilingual dispatch board](c24-two-scripts/) | `C24-0464` | 960 | 88 |
| [C25 · Reassigned volunteer badges](c25-retired-badges/) | `C25-0261` | 960 | 88 |
| [C26 · Closing shift with overlapping files](c26-handoff-close/) | `C26-0757` | 960 | 84 |
