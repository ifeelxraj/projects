import unittest
from payout.atm_simulator_payout_cases import STATES, compact, inventory, inputs, records, validate

SAMPLE=dict(code='P00',slug='small-drawer',title='Training',question='Can six be made?',faces=[400,300,100],stock=[2,3,4],
            requests=[600,1,100,200,300,400,500,601,700,800,900,2100,2200],cap=2,worked=1)


class ReferenceDrawers(unittest.TestCase):
    def test_all_inputs_are_distinct_materialized_quotes(self):
        rows=list(records(SAMPLE));self.assertEqual(len(rows),936)
        self.assertEqual(len(set(compact(r['inputs']) for r in rows)),936)
        self.assertEqual(len(set(inventory(SAMPLE['stock'],state) for state in STATES)),9)
        self.assertEqual(rows[0]['expected']['use'],[0,2,0]);self.assertEqual(rows[-1]['inputs'], inputs(SAMPLE,936))
        self.assertEqual({r['expected']['outcome'] for r in rows},{'ready','no-exact-mix','short-stock','note-limit'})

    def test_rejects_repeated_amounts_and_impossible_refills(self):
        for change in [dict(requests=[100]*13),dict(stock=[12,3,4]),dict(worked=0)]:
            with self.assertRaises(ValueError):validate(dict(SAMPLE,**change))
