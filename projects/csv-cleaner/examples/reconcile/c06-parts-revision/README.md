# C06 · Versioned components

Two revisions share a part code. Which payload change survives when drawing revisions join the key?

**Worked case: `C06-0205`.** Apply the `revise` edit with `snapshot` delivery, then compare the `annotated` view under `literal` policy. Key: `part, drawing`. Payload: `finish, quantity, revision note`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 3 | 1 | 1 | 1 |

The first differing normalized key is `["BR-3","R1"]` (**one-for-one**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "BR-3",
    "R1"
  ],
  "kind": "one-for-one",
  "matched": 1,
  "before": [
    {
      "values": [
        "Matte",
        "10",
        "older drawing"
      ],
      "copies": 1
    }
  ],
  "after": [
    {
      "values": [
        "Satin",
        "10",
        "older drawing"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C06-0205
python3 -m csvclean.csv_cleaner_compare_lab check C06
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
