import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from payout.atm_simulator_payout_cases import compact,records
from payout.atm_simulator_payout_relations import review
from test_atm_simulator_payout_cases import SAMPLE


class RelatedQuotes(unittest.TestCase):
    def test_capping_never_expands_and_refilling_never_removes_a_plan(self):
        with TemporaryDirectory() as tmp:
            f=Path(tmp)/'atm_simulator_payout_001.jsonl';rows=list(records(SAMPLE))
            def store():f.write_text(''.join(compact(r)+'\n' for r in rows))
            store();self.assertEqual(review(f.parent,SAMPLE),{'chapter':'P00','decisions':936,'cap_pairs':468,'refill_pairs':208})
            rows[1]['expected']['eligible_plans']=1000;store()
            with self.assertRaises(ValueError):review(f.parent,SAMPLE)
