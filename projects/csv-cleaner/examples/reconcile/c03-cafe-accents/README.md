# C03 · A café label in two Unicode forms

Is a decomposed accent a new counter ID or a different spelling of the same one?

**Worked case: `C03-0463`.** Apply the `spell-key` edit with `snapshot` delivery, then compare the `annotated` view under `fold-keys` policy. Key: `counter, station`. Payload: `roast, bags, card`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 4 | 0 | 0 | 0 |

Every projected occurrence cancels. Equal here means equal **under this view and policy**, not necessarily byte-identical source files.

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C03-0463
python3 -m csvclean.csv_cleaner_compare_lab check C03
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
