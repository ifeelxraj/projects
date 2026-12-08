# C24 · Bilingual dispatch board

A Devanagari route code and its Latin transliteration are not interchangeable under Unicode case folding.

**Worked case: `C24-0464`.** Apply the `spell-key` edit with `snapshot` delivery, then compare the `annotated` view under `fold-both` policy. Key: `रूट, stop`. Payload: `कार्य, copies, टिप्पणी`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 3 | 1 | 1 | 2 |

The first differing normalized key is `["neela","a"]` (**extra-after**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "neela",
    "a"
  ],
  "kind": "extra-after",
  "matched": 1,
  "before": [],
  "after": [
    {
      "values": [
        "रोक",
        "2",
        "नीली पट्टी"
      ],
      "copies": 1
    }
  ]
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C24-0464
python3 -m csvclean.csv_cleaner_compare_lab check C24
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **88** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
