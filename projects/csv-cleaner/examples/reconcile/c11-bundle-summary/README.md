# C11 · A bundle headline hides a swap

Which discrepancies are invisible if two differently labelled steps have the same overall multiset?

**Worked case: `C11-0641`.** Apply the `swap` edit with `snapshot` delivery, then compare the `headline` view under `literal` policy. Key: `bundle`. Payload: `condition`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 4 | 0 | 0 | 0 |

Every projected occurrence cancels. Equal here means equal **under this view and policy**, not necessarily byte-identical source files.

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C11-0641
python3 -m csvclean.csv_cleaner_compare_lab check C11
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
