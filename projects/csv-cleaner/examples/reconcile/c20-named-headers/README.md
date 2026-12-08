# C20 · Names with spaces and accents

How do projected fields stay aligned when both the header order and delimiter change?

**Worked case: `C20-0233`.** Apply the `revise` edit with `archive` delivery, then compare the `line` view under `literal` policy. Key: `référence, sous lot`. Payload: `aspect, compte`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 4 | 3 | 2 | 1 | 2 |

The first differing normalized key is `["FE-1","A"]` (**one-for-one**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "FE-1",
    "A"
  ],
  "kind": "one-for-one",
  "matched": 0,
  "before": [
    {
      "values": [
        "Lisse",
        "2"
      ],
      "copies": 1
    }
  ],
  "after": [
    {
      "values": [
        "Mat",
        "2"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C20-0233
python3 -m csvclean.csv_cleaner_compare_lab check C20
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
