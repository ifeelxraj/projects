# Independently checking a Signal School case

**Address:** `course.mission.NNN`, with `001 ≤ NNN ≤ 128`. Get course and mission IDs from `node signal_school_cli.mjs courses`. The corresponding line in `cases/<course>/signal_school_<mission>.jsonl` has:

| Field | Meaning |
| --- | --- |
| `id` | Stable address of this case; not an encoded diagnosis. |
| `x` | Seven ordered arrays of integer readings. Their names, units, operation and limits are in the local course contract. |
| `expect` | Gate IDs that should hold, in contract order. Empty means the evidence clears all seven. Not supplied in a blind CLI drill. |
| `repairs` | `[gateIndex, replacementReadings]` pairs. Only held gates may be replaced; applying all replacements clears the brief. These are hypothetical evidence slips, not instructions to change a real record. |
| `swap` | One replacement tuple that flips precisely one gate, keeping the other six decisions and all limits unchanged. |

**Worked boundary:** for a linear-light design sample with values `[400,50]`, the contrast operator returns `100 × (400+50)/(50+50) = 450`. A `min=450` requirement passes exactly. A lighter reading of `399` returns `449`, which fails even if a rounded presentation looks similar. For window overlap, `[80,110,95,132]` yields `min(110,132) − max(80,95) = 15` minutes. Touching, non-overlapping intervals yield zero, never a negative duration.

## Verify a complete brief

From this project directory:

```sh
python3 signal_school_author.py inclusive form | node signal_school_check.mjs --stdin inclusive form
python3 signal_school_audit.py
```

The first command should print `128`. The full release has 72 packs and 9,216 verified exercises. Its framed content digest is `0e387732192e1d236643ddf29e7a677c3aafae53fd1a69340ae833919b7715b5`: iterate courses and missions in manifest order and update SHA-256 with the UTF-8 relative pack path, a zero byte, then the exact pack bytes. This identifies a data release; it is not a signature or proof that a real project is safe.

## Make a useful contribution

If a result seems wrong, include the **case ID, raw readings, rule, expected numerical result, actual result and reproduction command**. Please use the public synthetic case rather than a private incident, contact detail or calendar. A correction should make a meaningful new check pass without removing the old evidence. Mark a changed data version explicitly rather than renaming a case to hide a changed answer. An independent implementation, accessibility test, or documented boundary error is more useful than a cosmetic change to a counter.
