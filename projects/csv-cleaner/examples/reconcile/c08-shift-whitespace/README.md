# C08 · Whitespace at shift handover

A padded shift code is not an extra team unless the key policy treats whitespace literally.

**Worked case: `C08-0394`.** Apply the `pad-key` edit with `snapshot` delivery, then compare the `line` view under `trimmed` policy. Key: `team, shift`. Payload: `duty, hours`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 4 | 0 | 0 | 0 |

Every projected occurrence cancels. Equal here means equal **under this view and policy**, not necessarily byte-identical source files.

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C08-0394
python3 -m csvclean.csv_cleaner_compare_lab check C08
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
