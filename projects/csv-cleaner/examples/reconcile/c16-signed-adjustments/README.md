# C16 · Signed quantities are not rounded

Do +02, 2 and -2 remain distinct text when the business value is a signed movement?

**Worked case: `C16-0592`.** Apply the `spell-value` edit with `snapshot` delivery, then compare the `annotated` view under `fold-both` policy. Key: `voucher, pocket`. Payload: `delta, scale, basis`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 3 | 1 | 1 | 1 |

The first differing normalized key is `["n-07","old"]` (**one-for-one**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "n-07",
    "old"
  ],
  "kind": "one-for-one",
  "matched": 0,
  "before": [
    {
      "values": [
        "+02",
        "ones",
        "credit"
      ],
      "copies": 1
    }
  ],
  "after": [
    {
      "values": [
        "2",
        "ones",
        "credit"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C16-0592
python3 -m csvclean.csv_cleaner_compare_lab check C16
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **80** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
