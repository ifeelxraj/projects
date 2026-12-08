# C18 · Date-like labels in a register

Will a literal reporting period silently become a date or lose a significant leading zero?

**Worked case: `C18-0455`.** Apply the `spell-key` edit with `snapshot` delivery, then compare the `ledger` view under `fold-keys` policy. Key: `period`. Payload: `section, entry, pages, series`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 3 | 1 | 1 | 2 |

The first differing normalized key is `["2026-01"]` (**extra-before**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "2026-01"
  ],
  "kind": "extra-before",
  "matched": 1,
  "before": [
    {
      "values": [
        "A",
        "001",
        "2",
        "bound"
      ],
      "copies": 1
    }
  ],
  "after": []
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C18-0455
python3 -m csvclean.csv_cleaner_compare_lab check C18
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **72** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
