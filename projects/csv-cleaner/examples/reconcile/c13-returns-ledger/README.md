# C13 · Dispatch and return on one reference

A return attached to a dispatch changes direction without erasing the original receipt.

**Worked case: `C13-0757`.** Apply the `restate` edit with `overlap` delivery, then compare the `ledger` view under `literal` policy. Key: `ref`. Payload: `leg, movement, cases, seal`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 6 | 7 | 4 | 2 | 3 | 2 |

The first differing normalized key is `["TX-2"]` (**unpaired**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "TX-2"
  ],
  "kind": "unpaired",
  "matched": 2,
  "before": [
    {
      "values": [
        "back",
        "Return",
        "1",
        "red"
      ],
      "copies": 1
    },
    {
      "values": [
        "out",
        "Out",
        "4",
        "green"
      ],
      "copies": 1
    }
  ],
  "after": [
    {
      "values": [
        "back",
        "Inbound",
        "1",
        "red"
      ],
      "copies": 1
    },
    {
      "values": [
        "out",
        "Inbound",
        "4",
        "green"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C13-0757
python3 -m csvclean.csv_cleaner_compare_lab check C13
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
