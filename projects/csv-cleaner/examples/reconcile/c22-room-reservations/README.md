# C22 · A booking and a waitlist entry

What happens when a waitlisted line is moved onto a key which already has a confirmed line?

**Worked case: `C22-0381`.** Apply the `move-line` edit with `overlap` delivery, then compare the `annotated` view under `literal` policy. Key: `booking, room`. Payload: `state, seats, request`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 6 | 4 | 1 | 2 | 2 |

The first differing normalized key is `["RES-1","Hall"]` (**extra-after**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "RES-1",
    "Hall"
  ],
  "kind": "extra-after",
  "matched": 3,
  "before": [],
  "after": [
    {
      "values": [
        "Confirmed",
        "8",
        "late change"
      ],
      "copies": 1
    },
    {
      "values": [
        "Confirmed",
        "8",
        "projector"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C22-0381
python3 -m csvclean.csv_cleaner_compare_lab check C22
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **88** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
