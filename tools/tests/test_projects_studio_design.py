import copy
import json
from pathlib import Path
import unittest

from tools.studio import design


BRIEFS = json.loads((Path(__file__).resolve().parents[1] / "studio/briefs.json").read_text())


class DesignTests(unittest.TestCase):
    def test_all_reviewed_fallbacks_have_distinct_behavior_and_true_examples(self):
        plans = [design.validate(b) for b in BRIEFS]
        self.assertEqual(len({d.shape_id for d in plans}), len(plans))
        self.assertEqual(len({d.behavior_id for d in plans}), len(plans))
        for d in plans:
            self.assertEqual(d.results(d.spec["example"]["values"]), d.spec["example"]["expected"])

    def test_formula_language_is_data_only_and_total_on_input_domain(self):
        for source in (
            "a.__class__",
            "process()",
            "a ** 200",
            "a[b]",
            "a/(b-c)",
            "a/0",
            "True",
            "a*b*c*c",
        ):
            with self.subTest(source=source), self.assertRaises(design.Invalid):
                design.parse(source)
        self.assertEqual(
            design.javascript(design.parse("ceil((a+b)/c)")), "Math.ceil(((a + b) / c))"
        )

    def test_relabel_or_variable_swap_does_not_make_a_new_project(self):
        old = design.validate(BRIEFS[0])
        other = copy.deepcopy(BRIEFS[0])
        other["name"] = "Another Jar"
        for out in other["outputs"]:
            out["formula"] = out["formula"].replace("a-b", "b-a")
        other["example"]["values"] = [60, 180, 6]
        renamed = design.validate(other)
        self.assertEqual((renamed.shape_id, renamed.behavior_id), (old.shape_id, old.behavior_id))

    def test_bad_examples_and_markup_never_reach_the_renderer(self):
        for field, v in [
            ("name", "../bad"),
            ("purpose", "<script>"),
            ("example", {"values": [1, 1, 1], "expected": [7, 9]}),
        ]:
            with self.subTest(field=field), self.assertRaises(design.Invalid):
                design.validate({**BRIEFS[0], field: v})
