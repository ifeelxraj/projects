# C04 · What the signed note adds

A correction disappears from status-only reports. Is it still in the annotated work log?

**Worked case: `C04-0781`.** Apply the `erase-note` edit with `snapshot` delivery, then compare the `annotated` view under `literal` policy. Key: `docket, task`. Payload: `decision, hours, signed note`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 3 | 1 | 1 | 1 |

The first differing normalized key is `["RK-05","edge"]` (**one-for-one**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "RK-05",
    "edge"
  ],
  "kind": "one-for-one",
  "matched": 0,
  "before": [
    {
      "values": [
        "Ready",
        "1.0",
        "checked by second desk"
      ],
      "copies": 1
    }
  ],
  "after": [
    {
      "values": [
        "Ready",
        "1.0",
        ""
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C04-0781
python3 -m csvclean.csv_cleaner_compare_lab check C04
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
