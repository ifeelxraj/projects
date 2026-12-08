# C23 · Quoted labels on an audio cue sheet

Are embedded quotes and punctuation preserved when raw cues are replayed through the public command?

**Worked case: `C23-0301`.** Apply the `rekey` edit with `archive` delivery, then compare the `annotated` view under `literal` policy. Key: `set, cue`. Payload: `mix, takes, slate`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 4 | 3 | 2 | 1 | 3 |

The first differing normalized key is `["ACT \"B\"","1"]` (**gone-key**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "ACT \"B\"",
    "1"
  ],
  "kind": "gone-key",
  "matched": 0,
  "before": [
    {
      "values": [
        "Dry",
        "2",
        "say \"in\", then fade"
      ],
      "copies": 1
    }
  ],
  "after": []
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C23-0301
python3 -m csvclean.csv_cleaner_compare_lab check C23
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
