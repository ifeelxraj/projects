"""Author small offline projects, not date-stamped copies of a fixed application.

Fieldwork authors practical workbenches and case files. The original four families
remain available as the occasional legacy slot and retain their archive identities.
"""

from collections import Counter, deque
from datetime import date
from itertools import product
import json
import math
from pathlib import Path
import random

from . import agenda, design
from .fieldwork import cases
from .fieldwork.catalog import LEGACY, TOPICS, slot

HERE = Path(__file__).resolve().parent
FIRST = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[:7]
FAMILIES = (*TOPICS, *LEGACY)
TIMES = "Dawn Dusk Midnight Moonrise Sunrise Sunset Morning Evening Spring Summer Autumn Winter Solstice Equinox Rainy Misty Starry Sunny Breezy Velvet Amber Silver Golden Violet Indigo Ruby Jade Coral Opal Ivory".split()
PLACES = "Jetty Orchard Garden Harbor Terrace Meadow Island Ferry Lighthouse Footbridge Station Pier Arcade Cove Crossing Lookout Courtyard Market Pavilion Gallery Library Balcony Lake Cottage Loft Workshop Bistro Promenade Conservatory Atrium".split()


def compact(obj):
    return json.dumps(
        obj, sort_keys=True, separators=(",", ":"), ensure_ascii=True, allow_nan=False
    )


def identity(kind, rules):
    if kind in TOPICS:
        return cases.signature(kind, rules)
    if kind == "agenda":
        return agenda.signature(rules)
    if kind == "planner":
        return design.validate(rules).shape_id
    # The same transition system with buttons merely renamed is not a new game.
    return design.digest([kind, sorted(rules["moves"])])


def transition(state, permutation):
    return "".join(state[i] for i in permutation)


def inverse(p):
    return tuple(p.index(i) for i in range(len(p)))


def ribbon_solutions(moves):
    """Reverse BFS gives one shortest route home from every reachable arrangement."""
    back = [inverse(p) for p in moves]
    paths = {FIRST: ()}
    todo = deque([FIRST])
    while todo:
        state = todo.popleft()
        for button, p in enumerate(back):
            previous = transition(state, p)
            if previous not in paths:
                paths[previous] = (button,) + paths[state]
                todo.append(previous)
    return paths


def ribbon_system(rng):
    moves, labels = [], []
    for length in (2, 3, 3, 4):
        cycle = rng.sample(range(len(FIRST)), length)
        p = list(range(len(FIRST)))
        for src, dst in zip(cycle, cycle[1:] + cycle[:1]):
            p[dst] = src
        moves.append(p)
        labels.append(
            ("Swap " if length == 2 else "Pass around ") + " → ".join(str(x + 1) for x in cycle)
        )
    if len({tuple(p) for p in moves}) != len(moves):
        return None
    paths = ribbon_solutions(moves)
    if len(paths) < 2500:
        return None
    cards = [
        (len(path), {"start": state, "answer": list(path)})
        for state, path in paths.items()
        if len(path) >= 3
    ]
    return {"moves": moves, "labels": labels}, cards


def lantern_system(rng):
    moves, labels = [], []
    for pos in range(12):
        near = [q for q in range(12) if 0 < abs(pos // 4 - q // 4) + abs(pos % 4 - q % 4) <= 2]
        cells = sorted([pos] + rng.sample(near, rng.choice((1, 2, 3))))
        moves.append(sum(1 << n for n in cells))
        labels.append("Toggle " + ", ".join(str(n + 1) for n in cells))
    # Enumerate the vector space once. Reject a dependent wiring; every
    # published constellation must have exactly one minimal set of switches.
    reach = {0: ()}
    for i, mask in enumerate(moves):
        flips = {state ^ mask: (*path, i) for state, path in reach.items()}
        if flips.keys() & reach.keys():
            return None
        reach.update(flips)
    cards = [
        (len(path), {"goal": state, "answer": list(path)})
        for state, path in reach.items()
        if 3 <= len(path) <= 10
    ]
    return {"moves": moves, "labels": labels}, cards


def rounded(value):
    return math.floor(value * 1000 + 0.5) / 1000


def planner_cards(plan, rng, count):
    cards, seen = [], set()
    for _ in range(count * 80):
        opts = []
        for field in plan.spec["inputs"]:
            unit = field["unit"]
            scale = {
                "coins": 5,
                "centimetres": 5,
                "millilitres": 50,
                "stitches": 3,
                "seconds": 5,
                "minutes": 2,
                "pages": 2,
            }.get(unit, 1)
            start, step = rng.randint(1, 22), rng.randint(1, 8)
            opts.append([scale * (start + i * step) for i in range(3)])
        signature = compact(opts)
        if signature in seen:
            continue
        possibilities = {}
        for values in product(*opts):
            target = tuple(map(rounded, plan.results(values)))
            possibilities.setdefault(target, []).append(values)
        # Neither partner can solve this alone from their clue. The pair can.
        alternatives = [Counter(t[i] for t in possibilities) for i in range(2)]
        choices = [
            (t, vs[0])
            for t, vs in possibilities.items()
            if len(vs) == 1
            and min(t) >= 0
            and max(t) > 0
            and vs[0] != tuple(o[0] for o in opts)
            and all(counts[t[i]] > 1 for i, counts in enumerate(alternatives))
        ]
        if choices:
            target, values = rng.choice(choices)
            seen.add(signature)
            cards.append({"options": opts, "target": target, "answer": list(values)})
            if len(cards) == count:
                return cards
    raise ValueError("Could not build enough distinct, unambiguous planning challenges.")


def choose_cards(pool, count, rng):
    # Interleave difficulty bands instead of handing a beginner the whole hard tail.
    pool = sorted(pool, key=lambda item: item[0])
    bands = [pool[i * len(pool) // 3 : (i + 1) * len(pool) // 3] for i in range(3)]
    for b in bands:
        rng.shuffle(b)
    return [bands[i % 3].pop()[1] for i in range(count)]


def generate(day, count, prior, *, family=None):
    calendar_day = date.fromisoformat(day)
    if calendar_day.isoformat() != day or not 1 <= count <= 300:
        raise ValueError("Expected an ISO day and 1..300 activities.")
    if any(p["day"] == day for p in prior):
        raise ValueError("A project for this edition day already exists.")
    used = {p["fingerprint"] for p in prior}
    names = {p["name"] for p in prior}
    rng = random.Random("between-us/studio/v1/" + day)
    family = family or slot(calendar_day)
    if family in TOPICS:
        return cases.build(family, day, count, used, names)
    if family not in FAMILIES:
        raise ValueError("Unknown studio family.")
    if family == "planner":
        plans = [design.validate(raw) for raw in json.loads((HERE / "briefs.json").read_text())]
        rng.shuffle(plans)
        plan = next(
            (p for p in plans if p.shape_id not in used and p.spec["name"] not in names), None
        )
        if plan is not None:
            rules, name, purpose = plan.spec, plan.spec["name"], plan.spec["purpose"]
            cards = planner_cards(plan, rng, count)
        else:
            # Reviewed planners are finite; the other authors create new executable
            # mechanics without anyone having to stock an idea queue or supply a key.
            family = "agenda"
    if family == "agenda":
        candidate = agenda.compose(rng, used)
        if candidate is None:
            family = rng.choice(("lantern", "ribbon"))
        else:
            theme, plan = candidate
            rules = plan.spec
            name = f"{rng.choice(TIMES)} {theme['name']}"
            if name in names:
                name += " · " + identity(family, rules)[:6]
            purpose = theme["purpose"]
            cards = planner_cards(plan, rng, count)
    if family in ("lantern", "ribbon"):
        for _ in range(384):
            result = (ribbon_system if family == "ribbon" else lantern_system)(rng)
            if result is not None and identity(family, result[0]) not in used:
                rules, pool = result
                break
        else:
            raise ValueError("No sufficiently different, solvable rule system; refusing a reskin.")
        suffix = "Ribbon Club" if family == "ribbon" else "Lantern Club"
        name = f"{rng.choice(TIMES)} {rng.choice(PLACES)} {suffix}"
        # Preserve a readable title if two genuinely different designs share a setting.
        if name in names:
            name = f"{name} · {identity(family, rules)[:6]}"
        purpose = (
            "Bring seven keepsakes back into alphabetical order using this club’s four special moves."
            if family == "ribbon"
            else "Build a constellation together using a switchboard with its own wiring."
        )
        cards = choose_cards(pool, count, rng)
    labels = rng.sample([f"{a} {b}" for a in TIMES for b in PLACES], count)
    for label, card in zip(labels, cards):
        card["title"] = label
    meta = dict(
        format=1,
        day=day,
        kind=family,
        name=name,
        purpose=purpose,
        rules=rules,
        fingerprint=identity(family, rules),
    )
    return meta, cards


def compile_js(meta):
    """Emit executable edition-specific rules, independently replayed by Node."""
    kind, rules = meta["kind"], meta["rules"]
    if kind in TOPICS:
        return cases.compile_js(meta)
    if kind == "agenda":
        logic, api = agenda.javascript(rules), "calculate, timeline"
    elif kind == "planner":
        plan = design.validate(rules)
        exprs = ", ".join(design.javascript(n) for n in plan.formulas)
        logic = f"""function calculate(values) {{
    if (values.length !== 3 || !values.every(n => Number.isInteger(n) && n >= 1 && n <= {design.MAX_INPUT}))
      throw new RangeError('Use whole numbers between 1 and {design.MAX_INPUT}.');
    const [a, b, c] = values;
    return [{exprs}].map(n => Math.floor(1000 * n + 0.5) / 1000);
  }}"""
        api = "calculate"
    else:
        lines = []
        for idx, move in enumerate(rules["moves"]):
            effect = (
                f"state ^ {move:#05x}"
                if kind == "lantern"
                else " + ".join(f"state[{i}]" for i in move)
            )
            lines.append(f"      case {idx}: return {effect};")
        logic = (
            "function step(state, button) {\n    switch (button) {\n"
            + "\n".join(lines)
            + "\n      default: throw new RangeError('Unknown move');\n    }\n  }"
        )
        api = "step"
    return (
        "// Compiled rules specific to this edition. No network or third-party code.\n"
        + f"globalThis.NightGame = (() => {{\n  const meta = {compact(meta)};\n  {logic}\n  return {{ meta, {api} }};\n}})();\n"
    )
