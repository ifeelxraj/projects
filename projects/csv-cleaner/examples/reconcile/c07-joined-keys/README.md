# C07 · A delimiter inside a composite key

Would joining tuple components with a pipe confuse these two legitimately different keys?

**Worked case: `C07-0329`.** Apply the `move-line` edit with `snapshot` delivery, then compare the `line` view under `literal` policy. Key: `route, bay`. Payload: `task, boxes`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 3 | 1 | 1 | 2 |

The first differing normalized key is `["A|B","B|D"]` (**new-key**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "A|B",
    "B|D"
  ],
  "kind": "new-key",
  "matched": 0,
  "before": [],
  "after": [
    {
      "values": [
        "Load",
        "2"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C07-0329
python3 -m csvclean.csv_cleaner_compare_lab check C07
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
