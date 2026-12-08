# C12 · The row the archive still carries

Does a retained archive row cancel a new arrival with the same ID but different payload?

**Worked case: `C12-0933`.** Apply the `arrival` edit with `archive` delivery, then compare the `ledger` view under `literal` policy. Key: `accession`. Payload: `drawer, state, sheets, annotation`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 5 | 4 | 1 | 1 | 1 |

The first differing normalized key is `["FOLIO-20"]` (**one-for-one**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "FOLIO-20"
  ],
  "kind": "one-for-one",
  "matched": 0,
  "before": [
    {
      "values": [
        "C",
        "Filed",
        "set",
        "prior export"
      ],
      "copies": 1
    }
  ],
  "after": [
    {
      "values": [
        "B",
        "Bound",
        "set",
        "numbered"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C12-0933
python3 -m csvclean.csv_cleaner_compare_lab check C12
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
