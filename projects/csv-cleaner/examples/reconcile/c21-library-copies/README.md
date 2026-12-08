# C21 · A shelf card belongs to multiple copies

A missing card is not proof that all copies with that catalogue number were withdrawn.

**Worked case: `C21-0077`.** Apply the `omit` edit with `snapshot` delivery, then compare the `annotated` view under `literal` policy. Key: `catalogue, copy`. Payload: `shelf, loan, card`.

| Before rows | After rows | Identical copies | Before only | After only | Differing keys |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 3 | 3 | 1 | 0 | 1 |

The first differing normalized key is `["BK-77","A"]` (**extra-before**). Identical copies are removed from both sides before comparing leftovers. Here is the complete residual for that key:

```json
{
  "key": [
    "BK-77",
    "A"
  ],
  "kind": "extra-before",
  "matched": 1,
  "before": [
    {
      "values": [
        "North",
        "week",
        "card one"
      ],
      "copies": 1
    }
  ],
  "after": []
}
```

From `projects/csv-cleaner`:

```sh
python3 -m csvclean.csv_cleaner_compare_lab show C21-0077
python3 -m csvclean.csv_cleaner_compare_lab check C21
```

The [source template](csv-cleaner-export-pair.json) is fictional. Its 960 cases combine 15 export edits, four deliveries, four views and four normalization policies. **84** compare equal under their selected policies. Replay checks every key, payload and copy count against a separate logical-row calculation before checking the stored digest. [Workbook index](../).
