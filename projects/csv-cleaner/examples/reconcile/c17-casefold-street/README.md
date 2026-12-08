# C17 · When two street codes fold together

A case fold can merge two raw keys. Does the comparison still preserve every delivery copy?

**Worked case: `C17-0511`.** Apply the `spell-key` edit with `overlap` delivery, then compare the `annotated` view under `fold-keys` policy. Key: `district, stop`. Payload: `service, runs, sign`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 6 | 5 | 0 | 1 | 1 |

The first differing normalized key is `["gasse","3"]` (**extra-after**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "gasse",
    "3"
  ],
  "kind": "extra-after",
  "matched": 1,
  "before": [],
  "after": [
    {
      "values": [
        "Tag",
        "4",
        "east loop"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C17-0511
python3 -m csvclean.csv_cleaner_compare_lab check C17
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
