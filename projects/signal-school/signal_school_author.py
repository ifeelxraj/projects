"""Rebuild one open decision-table pack on stdout. No Git, model, network or machine access beyond reading the course file."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import random
import re

ROOT = Path(__file__).resolve().parent


def sample(rule, value, rng):
    """Construct raw readings for the desired boundary value, independently of the JS scorer."""
    op, step = rule["op"], rule["step"]
    if op == "sum":
        a = rng.randrange(value + 1)
        return [a, value - a]
    if op == "net":
        other = rng.randint(0, max(2, value // 3 + step))
        return [value + other, other]
    if op in ("min", "max"):
        delta = rng.randint(1, step * 3 + 1)
        z = [value, value + delta if op == "min" else max(0, value - delta)]
        rng.shuffle(z)
        return z
    if op == "overlap":
        t = rng.randint(180, 840)
        z = [[t - rng.randint(1, 55), t + value], [t, t + value + rng.randint(1, 75)]]
        rng.shuffle(z)
        return z[0] + z[1]
    if op == "contrast":
        k = rng.randint(1, 1050 // value)
        return [value * k - 50, 100 * k - 50]
    k = rng.randint(1, 9)
    return [value * k, {"pct": 100, "permille": 1000, "ratio": 1}[op] * k]


def observation(rule, limit, fail, rng):
    sign = 1 if rule["side"] == "min" else -1
    distance = rng.choice([1, rule["step"], rule["step"] * 2]) if fail else rng.choice([0, 0, 1, rule["step"]])
    value = limit + sign * distance * (-1 if fail else 1)
    low = 100 if rule["op"] == "contrast" else 0
    return sample(rule, max(low, min(rule["cap"], value)), rng)


def cases(course, mission):
    seed = f"signal-school:v1/{course['id']}/{mission['id']}"
    # No serial number encodes the answer. Each of seven gates independently passes or holds.
    order = list(range(128))
    random.Random(int(sha256((seed + '/order').encode()).hexdigest(), 16)).shuffle(order)
    for i, mask in enumerate(order, 1):
        rng = random.Random(int(sha256(f"{seed}/{i}".encode()).hexdigest(), 16))
        x, expect, repairs = [], [], []
        for j, (r, limit) in enumerate(zip(course["rules"], mission["limits"])):
            fail = bool(mask & (1 << j))
            x.append(observation(r, limit, fail, rng))
            if fail:
                expect.append(r["id"])
                repairs.append([j, sample(r, limit, rng)])
        pivot = (i + order[0]) % 7
        swap = observation(course["rules"][pivot], mission["limits"][pivot], not bool(mask & (1 << pivot)), rng)
        yield {"id": f"{course['id']}.{mission['id']}.{i:03}", "x": x, "expect": expect, "repairs": repairs, "swap": [pivot, swap]}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("course")
    p.add_argument("mission")
    args = p.parse_args()
    if not all(re.fullmatch(r"[a-z][a-z0-9-]{0,39}", s) for s in [args.course, args.mission]):
        p.error("Use a published course and mission slug.")
    path = ROOT / "courses" / f"signal_school_{args.course}.json"
    if not path.is_file():
        p.error("Unknown course.")
    c = json.loads(path.read_text(encoding="utf-8"))
    m = next((m for m in c["missions"] if m["id"] == args.mission), None)
    if not m:
        p.error("Unknown mission.")
    for row in cases(c, m):
        print(json.dumps(row, separators=(",", ":")))


if __name__ == "__main__":
    main()
