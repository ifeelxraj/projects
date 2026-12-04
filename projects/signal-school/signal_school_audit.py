"""Independent rational oracle and byte-for-byte replay of every published evidence pack."""

from fractions import Fraction
from pathlib import Path
import hashlib
import json
from signal_school_author import cases

ROOT = Path(__file__).resolve().parent


def amount(op, values):
    if len(values) != (4 if op == "overlap" else 2) or not all(
        type(v) is int and 0 <= v <= 10000000 for v in values
    ):
        raise ValueError("invalid evidence dimensions or sample")
    a, b, *rest = values
    if op == "overlap":
        c, d = rest
        if b < a or d < c:
            raise ValueError("reversed interval")
        return max(0, min(b, d) - max(a, c))
    if op == "sum":
        return a + b
    if op == "net":
        if b > a:
            raise ValueError("invalid deduction")
        return a - b
    if op == "min":
        return min(values)
    if op == "max":
        return max(values)
    if op == "contrast":
        if not 0 <= b <= a <= 1000:
            raise ValueError("invalid luminances")
        return 100 * Fraction(a + 50, b + 50)
    scales = {"ratio": 1, "pct": 100, "permille": 1000}
    if op not in scales or b == 0 or (op != "ratio" and a > b):
        raise ValueError("invalid rate")
    return scales[op] * Fraction(a, b)


def verdict(c, m, readings):
    if not len(readings) == len(c["rules"]) == len(m["limits"]) == 7:
        raise ValueError("seven gates required")
    out = []
    for rule, limit, values in zip(c["rules"], m["limits"], readings):
        actual = amount(rule["op"], values)
        if actual < limit if rule["side"] == "min" else actual > limit:
            out.append(rule["id"])
    return out


def audit(root=ROOT):
    digest = hashlib.sha256()
    count = 0
    packs = set()
    for key in json.loads((root / "signal_school_index.json").read_text()):
        c = json.loads((root / "courses" / f"signal_school_{key}.json").read_text())
        for m in c["missions"]:
            path = root / "cases" / key / ("signal_school_" + m["id"] + ".jsonl")
            packs.add(path)
            raw = path.read_bytes()
            rows = list(cases(c, m))
            seen = set()
            if raw != b"".join(
                (json.dumps(r, separators=(",", ":")) + "\n").encode() for r in rows
            ):
                raise ValueError(f"non-reproducible pack: {key}/{m['id']}")
            for r in rows:
                result = verdict(c, m, r["x"])
                signature = tuple(result)
                if signature in seen or result != r["expect"]:
                    raise ValueError("repeated or wrong decision")
                seen.add(signature)
                fixed = r["x"].copy()
                touched = []
                for j, readings in r["repairs"]:
                    fixed[j] = readings
                    touched.append(c["rules"][j]["id"])
                if touched != result or verdict(c, m, fixed):
                    raise ValueError("incomplete or unrelated repair")
                j, readings = r["swap"]
                alternative = r["x"].copy()
                alternative[j] = readings
                if set(result) ^ set(verdict(c, m, alternative)) != {c["rules"][j]["id"]}:
                    raise ValueError("counterfactual proof failed")
            if len(seen) != 128:
                raise ValueError("incomplete decision table")
            digest.update(path.relative_to(root).as_posix().encode() + b"\0" + raw)
            count += len(rows)
    if set((root / "cases").rglob("*.jsonl")) != packs:
        raise ValueError("unlisted reference pack")
    return {"missions": len(packs), "cases": count, "sha256": digest.hexdigest()}


if __name__ == "__main__":
    print(json.dumps(audit(), sort_keys=True))
