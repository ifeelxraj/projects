# C19 · A duplicate that is a second edition

Three identical impressions and one changed proof share a label. Which counts belong to which side?

**Worked case: `C19-0121`.** Apply the `omit` edit with `overlap` delivery, then compare the `line` view under `literal` policy. Key: `edition, plate`. Payload: `ink, sheets`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 6 | 6 | 5 | 1 | 1 | 2 |

The first differing normalized key is `["ED-A","front"]` (**extra-before**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "ED-A",
    "front"
  ],
  "kind": "extra-before",
  "matched": 2,
  "before": [
    {
      "values": [
        "Black",
        "6"
      ],
      "copies": 1
    }
  ],
  "after": []
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C19-0121
python3 -m csvclean.csv_cleaner_compare_lab check C19
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
