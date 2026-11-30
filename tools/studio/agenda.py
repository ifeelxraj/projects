"""Compile two-person date itineraries, not just new names for the same timer."""

import json
from math import gcd
from pathlib import Path

from .design import digest

THEMES = Path(__file__).with_name("workshops.json")


def critical_ratios(rules):
    pairs = [(len(s["you"]), len(s["partner"])) for s in rules["rounds"]]
    return {(left // gcd(left, right), right // gcd(left, right)) for left, right in pairs}


def signature(rules):
    # Each distinct staffing ratio is an actual breakpoint where the critical
    # path switches partners. Reject the same breakpoints even across themes.
    return digest(["agenda", sorted(critical_ratios(rules))])


def totals(rules, values):
    together, you, partner = values
    elapsed, waiting = 0, 0
    for rnd in rules["rounds"]:
        a = len(rnd["you"]) * you
        b = len(rnd["partner"]) * partner
        elapsed += max(a, b) + together
        waiting += abs(a - b)
    return [elapsed, waiting]


class Agenda:
    def __init__(self, spec):
        self.spec = spec

    def results(self, values):
        return totals(self.spec, values)


def compose(rng, used):
    themes = json.loads(THEMES.read_text(encoding="utf-8"))
    for _ in range(384):
        t = rng.choice(themes)
        stages = t["stages"] if rng.random() < 0.7 else [t["stages"][0], t["stages"][-1]]
        rounds = []
        for stage in stages:

            def lane():
                return rng.sample(stage["menu"], rng.randint(1, len(stage["menu"])))

            rounds.append(dict(you=lane(), partner=lane(), meet=stage["meet"]))
        rules = dict(
            rounds=rounds,
            inputs=[
                {"label": "One shared check-in", "unit": "minutes"},
                {"label": "Your time per solo task", "unit": "minutes"},
                {"label": "Their time per solo task", "unit": "minutes"},
            ],
            outputs=[
                {"label": "Elapsed date time", "unit": "minutes"},
                {"label": "Combined waiting at check-ins", "unit": "minutes"},
            ],
        )
        fingerprint = signature(rules)
        ratios = critical_ratios(rules)
        if len(ratios) != len(rounds) or fingerprint in used:
            continue
        values = [3, 2, 4]
        rules["example"] = {"values": values, "expected": totals(rules, values)}
        return t, Agenda(rules)
    return None  # Other authors can still make a new game, never a repeat.


def javascript(rules):
    # Unroll the actual parallel tasks into the edition's executable timeline.
    chunks = []
    for i, rnd in enumerate(rules["rounds"]):
        chunks.append(
            f"""    place({i}, {len(rnd['you'])} * you, {len(rnd['partner'])} * partner);"""
        )
    return (
        """function timeline(values) {
    if (values.length !== 3 || !values.every(n => Number.isInteger(n) && n >= 1 && n <= 10000))
      throw new RangeError('Use whole numbers between 1 and 10000.');
    const [together, you, partner] = values, schedule = [];
    let start = 0;
    function place(round, left, right) {
      const meet = start + Math.max(left, right), end = meet + together;
      schedule.push({round, start, meet, end, waiting: Math.abs(left - right)});
      start = end;
    }
"""
        + "\n".join(chunks)
        + """
    return schedule;
  }
  function calculate(values) {
    const rows = timeline(values);
    return [rows[rows.length - 1].end, rows.reduce((n, row) => n + row.waiting, 0)];
  }"""
    )
