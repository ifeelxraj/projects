# C26 · Closing shift with overlapping files

At handoff both sides carry retry copies and a payload correction. What can be claimed without guessing row lineage?

**Worked case: `C26-0757`.** Apply the `restate` edit with `overlap` delivery, then compare the `ledger` view under `literal` policy. Key: `handoff`. Payload: `tray, result, batches, signoff`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 6 | 7 | 4 | 2 | 3 | 2 |

The first differing normalized key is `["HX-02"]` (**unpaired**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "HX-02"
  ],
  "kind": "unpaired",
  "matched": 2,
  "before": [
    {
      "values": [
        "A",
        "Sealed",
        "4",
        "blue tag"
      ],
      "copies": 1
    },
    {
      "values": [
        "B",
        "Open",
        "2",
        "needs count"
      ],
      "copies": 1
    }
  ],
  "after": [
    {
      "values": [
        "A",
        "Review",
        "4",
        "blue tag"
      ],
      "copies": 1
    },
    {
      "values": [
        "B",
        "Review",
        "2",
        "needs count"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C26-0757
python3 -m csvclean.csv_cleaner_compare_lab check C26
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
