# C25 · Reassigned volunteer badges

A retired badge appears as a new ID. Can the report avoid assuming two people are the same?

**Worked case: `C25-0261`.** Apply the `rekey` edit with `snapshot` delivery, then compare the `ledger` view under `literal` policy. Key: `badge`. Payload: `desk, role, days, stamp`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 3 | 1 | 1 | 2 |

The first differing normalized key is `["VR-21"]` (**new-key**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "VR-21"
  ],
  "kind": "new-key",
  "matched": 0,
  "before": [],
  "after": [
    {
      "values": [
        "door",
        "Guide",
        "2",
        "silver"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C25-0261
python3 -m csvclean.csv_cleaner_compare_lab check C25
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **88** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
