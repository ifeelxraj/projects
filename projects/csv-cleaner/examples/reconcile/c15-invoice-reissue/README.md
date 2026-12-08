# C15 · Reissued stationery invoice

A unit change and an extra reissue are independent facts. What evidence remains after exact cancellations?

**Worked case: `C15-0861`.** Apply the `unit` edit with `resend` delivery, then compare the `annotated` view under `literal` policy. Key: `invoice, line`. Payload: `paper, unit, remark`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 5 | 4 | 0 | 1 | 1 |

The first differing normalized key is `["IV-42","1"]` (**extra-after**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "IV-42",
    "1"
  ],
  "kind": "extra-after",
  "matched": 1,
  "before": [],
  "after": [
    {
      "values": [
        "Cream",
        "ream",
        "proof copy"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C15-0861
python3 -m csvclean.csv_cleaner_compare_lab check C15
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
