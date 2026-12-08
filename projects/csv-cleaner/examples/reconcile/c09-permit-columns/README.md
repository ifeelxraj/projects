# C09 · Re-exported permit columns

Can a reordered semicolon export still show a duplicated inspection rather than a field change?

**Worked case: `C09-0029`.** Apply the `unchanged` edit with `resend` delivery, then compare the `annotated` view under `literal` policy. Key: `permit, stage`. Payload: `verdict, days, memo`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 5 | 4 | 0 | 1 | 1 |

The first differing normalized key is `["PT-21","entry"]` (**extra-after**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "PT-21",
    "entry"
  ],
  "kind": "extra-after",
  "matched": 1,
  "before": [],
  "after": [
    {
      "values": [
        "Pass",
        "7",
        "initial"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C09-0029
python3 -m csvclean.csv_cleaner_compare_lab check C09
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
