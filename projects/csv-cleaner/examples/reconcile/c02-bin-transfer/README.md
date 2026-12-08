# C02 · One ticket, two storage bins

A ticket exchanges states between bins. Does ignoring the bin hide the move?

**Worked case: `C02-0649`.** Apply the `swap` edit with `snapshot` delivery, then compare the `line` view under `literal` policy. Key: `ticket, bin`. Payload: `state, pallets`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 6 | 6 | 4 | 2 | 2 | 2 |

The first differing normalized key is `["TR-08","B1"]` (**one-for-one**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "TR-08",
    "B1"
  ],
  "kind": "one-for-one",
  "matched": 0,
  "before": [
    {
      "values": [
        "Stored",
        "2"
      ],
      "copies": 1
    }
  ],
  "after": [
    {
      "values": [
        "Open",
        "2"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C02-0649
python3 -m csvclean.csv_cleaner_compare_lab check C02
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
