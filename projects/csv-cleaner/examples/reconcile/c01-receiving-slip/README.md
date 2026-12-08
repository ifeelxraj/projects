# C01 · Three copies on a receiving slip

A duplicate crate scan and a revised grade share a slip. Which copies actually cancel?

**Worked case: `C01-0709`.** Apply the `restate` edit with `snapshot` delivery, then compare the `ledger` view under `literal` policy. Key: `slip`. Payload: `line, grade, pieces, note`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 2 | 2 | 2 | 1 |

The first differing normalized key is `["DOCK-17"]` (**unpaired**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "DOCK-17"
  ],
  "kind": "unpaired",
  "matched": 1,
  "before": [
    {
      "values": [
        "A",
        "Accepted",
        "6",
        "blue seal"
      ],
      "copies": 1
    },
    {
      "values": [
        "B",
        "Hold",
        "3",
        "corner dent"
      ],
      "copies": 1
    }
  ],
  "after": [
    {
      "values": [
        "A",
        "inspect",
        "6",
        "blue seal"
      ],
      "copies": 1
    },
    {
      "values": [
        "B",
        "inspect",
        "3",
        "corner dent"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C01-0709
python3 -m csvclean.csv_cleaner_compare_lab check C01
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
