"""Calendar, preservation, corruption and local tool interoperability checks for the broad rotation."""

from collections import Counter
from datetime import timedelta
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest

from tools.projects_evening_batch import BRANCH
from tools.studio import author, editions
from tools.studio.fieldwork.catalog import EPOCH, LEGACY, TOPICS, slot


class FieldworkTests(unittest.TestCase):
    def test_each_block_contains_all_ten_new_topics_and_one_rotating_legacy_slot(self):
        for start in (EPOCH - timedelta(days=11), EPOCH, EPOCH + timedelta(days=365)):
            window = [slot(start + timedelta(days=i)) for i in range(44)]
            self.assertEqual(Counter(window), {**{t: 4 for t in TOPICS}, **{t: 1 for t in LEGACY}})
            for s in range(0, 44, 11):
                self.assertEqual(set(window[s : s + 11]) & set(TOPICS), set(TOPICS))
        self.assertEqual(slot(EPOCH), "claude-video")

    def test_different_rule_contracts_not_just_dates_or_record_titles(self):
        for topic in TOPICS:
            with self.subTest(topic=topic):
                m, c = editions.generate("2030-02-20", 4, [], family=topic)
                self.assertEqual((m, c), editions.generate("2030-02-20", 4, [], family=topic))
                self.assertEqual(
                    editions.identity(topic, dict(reversed(list(m["rules"].items())))),
                    m["fingerprint"],
                )
                m2, _ = editions.generate("2030-02-20", 4, [{**m, "day": "past"}], family=topic)
                self.assertNotEqual(m["fingerprint"], m2["fingerprint"])
                self.assertNotEqual(m["rules"], m2["rules"])

    def test_older_edition_and_broader_edition_can_share_the_same_archive(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            shelf = root / "nightly"
            shelf.mkdir()
            (shelf / "README.md").write_text(
                "| IST edition | Project | Kind |\n| --- | --- | --- |\n"
            )
            prior = []
            for day, kind in [("2026-11-29", "lantern"), ("2026-11-30", "claude-video")]:
                m, c = editions.generate(day, 2, prior, family=kind)
                author.render(shelf / day, m, c)
                author.update_shelf(root, prior, m)
                prior.append(m)
            self.assertEqual(author.history(root), prior)
            self.assertIn("Switchboard game", author.row(prior[0]))
            self.assertEqual([m["format"] for m in prior], [1, 2])

    def test_known_domain_results_and_corrupted_answer_rejection(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            for kind in TOPICS:
                m, c = editions.generate("2030-01-01", 3, [], family=kind)
                author.render(root / kind, m, c)
            # A valid app must also be committable: the publisher's first commit
            # runs this gate on the rendered tree, not on the compiler templates.
            for args in (
                ["init", "-q", "-b", BRANCH],
                ["add", "."],
                ["diff", "--cached", "--check"],
            ):
                subprocess.run(["git", *args], cwd=root, check=True)
            subprocess.run(
                ["node", str(Path(__file__).with_name("fieldwork_reference.cjs")), str(root)],
                check=True,
            )
            path = root / "recovery"
            module = path / "cards.js"
            with module.open("a") as out:
                out.write("NightCards[0].answer=(NightCards[0].answer+1)%3;\n")
            self.assertNotEqual(
                subprocess.run(["node", str(path / "check.cjs")], capture_output=True).returncode, 0
            )

    def test_creative_editions_expose_only_one_pure_stdio_tool(self):
        with TemporaryDirectory() as tmp:
            for kind in ("claude-tools", "claude-video"):
                m, c = editions.generate("2030-01-01", 1, [], family=kind)
                folder = Path(tmp) / kind
                author.render(folder, m, c)
                card = c[0]
                tool = "prepare_motion_storyboard" if kind == "claude-video" else m["rules"]["tool"]
                d = card["records"][card["answer"]]
                calls = [
                    ("initialize", {"protocolVersion": "2025-11-25"}),
                    ("tools/list", {}),
                    ("tools/call", {"name": tool, "arguments": d}),
                    ("tools/call", {"name": tool, "arguments": {}}),
                    ("tools/call", {"name": "other", "arguments": {}}),
                    ("resources/list", {}),
                ]
                lines = "".join(
                    json.dumps({"id": i, "jsonrpc": "2.0", "method": k, "params": v}) + "\n"
                    for i, (k, v) in enumerate(calls)
                )
                # Malformed or oversized lines cannot desynchronize the next request.
                lines = (
                    "{\n"
                    + "x" * 65537
                    + "\n"
                    + lines
                    + '{"jsonrpc":"2.0","method":"notifications/initialized"}\n'
                )
                out = subprocess.run(
                    ["node", str(folder / "rules.js"), "--mcp"],
                    input=lines,
                    capture_output=True,
                    text=True,
                    timeout=8,
                    check=True,
                )
                parse, large, a, b, c, d_bad, unknown, no_resources = map(
                    json.loads, out.stdout.splitlines()
                )
                self.assertEqual((parse["error"]["code"], large["error"]["code"]), (-32700, -32600))
                self.assertEqual(a["result"]["capabilities"], {"tools": {}})
                self.assertEqual([t["name"] for t in b["result"]["tools"]], [tool])
                self.assertTrue(b["result"]["tools"][0]["annotations"]["readOnlyHint"])
                self.assertFalse(c["result"]["isError"])
                data = json.loads(c["result"]["content"][0]["text"])
                self.assertEqual(data.get("storyboard", data.get("entry")), d)
                self.assertTrue(d_bad["result"]["isError"])
                self.assertEqual(unknown["error"]["code"], -32602)
                self.assertEqual(no_resources["error"]["code"], -32601)
