# C14 · Partial deliveries and retries

Can a repeated partial delivery be counted once too often even when all parcel marks look identical?

**Worked case: `C14-0157`.** Apply the `repeat` edit with `resend` delivery, then compare the `annotated` view under `literal` policy. Key: `manifest, parcel`. Payload: `arrival, pieces, stamp`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 7 | 5 | 0 | 2 | 1 |

The first differing normalized key is `["MF4","P1"]` (**extra-after**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "MF4",
    "P1"
  ],
  "kind": "extra-after",
  "matched": 3,
  "before": [],
  "after": [
    {
      "values": [
        "Partial",
        "3",
        "gate stamp"
      ],
      "copies": 2
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C14-0157
python3 -m csvclean.csv_cleaner_compare_lab check C14
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
