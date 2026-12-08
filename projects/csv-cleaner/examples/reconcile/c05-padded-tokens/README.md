# C05 · Number-looking IDs are text

The labels 007 and 7 look numeric. Can a comparator keep the two owners separate?

**Worked case: `C05-0453`.** Apply the `spell-key` edit with `snapshot` delivery, then compare the `ledger` view under `literal` policy. Key: `batch`. Payload: `slot, label, cartons, tag`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 3 | 1 | 1 | 2 |

The first differing normalized key is `["007"]` (**extra-before**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "007"
  ],
  "kind": "extra-before",
  "matched": 1,
  "before": [
    {
      "values": [
        "01",
        "Short",
        "02",
        "keep leading zeroes"
      ],
      "copies": 1
    }
  ],
  "after": []
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C05-0453
python3 -m csvclean.csv_cleaner_compare_lab check C05
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **76** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
