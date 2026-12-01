"""Check the laptop distribution against its standalone source without requiring either at runtime."""

import json
from pathlib import Path
import subprocess
import unittest


class LanternAtlasTests(unittest.TestCase):
    def test_the_two_distributions_have_identical_wiring_goals_and_chart_numbers(self):
        root = Path(__file__).resolve().parents[2]
        edition = root / "nightly" / "2026-12-01"
        meta = json.loads((edition / "edition.json").read_text())
        cards = [
            json.loads(line[len("NightCards.push(") : -2])
            for line in (edition / "cards.js").read_text().splitlines()
            if line.startswith("NightCards.push(") and line.endswith(");")
        ]
        atlas = json.loads(
            subprocess.check_output(
                [
                    "node",
                    "--input-type=module",
                    "-e",
                    "import {wiring,charts} from './long-distance/lantern-relay/lantern_relay_atlas.mjs';"
                    "console.log(JSON.stringify({wiring,charts}));",
                ],
                cwd=root,
                text=True,
            )
        )
        self.assertEqual(meta["kind"], "lantern")
        self.assertEqual(atlas["wiring"], meta["rules"]["moves"])
        self.assertEqual(atlas["charts"], [[c["goal"], c["title"]] for c in cards])
        self.assertEqual(len(cards), 120)
