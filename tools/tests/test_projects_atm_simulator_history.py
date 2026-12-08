import unittest
from tools.projects_atm_simulator_history import added, compact, contract


class PayoutHistory(unittest.TestCase):
    path='projects/atm-simulator/examples/payout/p01-greedy-trap/atm_simulator_payout_002.jsonl'
    title='test(atm-simulator): P01-0073 greedy-trap, 600c / opening, fewest-large / open'
    def test_requires_real_one_line_data_change(self):
        stats=[['1','0',self.path]];self.assertEqual(contract(self.title,stats),('P01',73,self.path))
        for title,r in [(self.title.replace('0073','0072'),stats),(self.title,[['1','1',self.path]]),('docs: claim a quote',stats)]:
            with self.assertRaises(ValueError):contract(title,r)
    def test_patch_enforces_position_and_cash_conservation(self):
        r=dict(id='P01-0073',inputs=dict(chapter='P01',state='opening',policy='fewest-large',faces=[400,300,100],stock=[2,3,4],amount=600,cap=None),expected=dict(outcome='ready',exact_plans=3,eligible_plans=3,minimum_notes=2,use=[0,2,0],left=[2,1,4]))
        case=('P01',73,self.path);patch=['+++ b/'+self.path,'@@ -0,0 +1 @@','+'+compact(r)]
        self.assertEqual(added(patch,case)[0],compact(r)+'\n')
        for bad in (patch[:1]+['@@ -1,0 +2 @@',patch[2]],patch[:2]+[patch[2].replace('"use":[0,2,0]','"use":[1,1,0]')],patch+[patch[-1]]):
            with self.assertRaises(ValueError):added(bad,case)
