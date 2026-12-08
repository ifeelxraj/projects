# C10 · Embedded physical newlines

A quoted note covers multiple physical lines. Is it still one occurrence after cross-dialect parsing?

**Worked case: `C10-0813`.** Apply the `erase-note` edit with `archive` delivery, then compare the `annotated` view under `literal` policy. Key: `work, piece`. Payload: `colour, rolls, note`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 4 | 3 | 2 | 1 | 2 |

The first differing normalized key is `["LOOM,1","edge"]` (**one-for-one**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "LOOM,1",
    "edge"
  ],
  "kind": "one-for-one",
  "matched": 0,
  "before": [
    {
      "values": [
        "Indigo",
        "2",
        "first pass\r\nsecond, \"narrow\" pass"
      ],
      "copies": 1
    }
  ],
  "after": [
    {
      "values": [
        "Indigo",
        "2",
        ""
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C10-0813
python3 -m csvclean.csv_cleaner_compare_lab check C10
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
