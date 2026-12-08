import unittest
from payout.atm_simulator_payout_compare import compare


class CompareChoices(unittest.TestCase):
    def test_reserving_is_a_preference_not_a_prohibition(self):
        c=dict(id='P00-0001',inputs=dict(faces=[400,300,100],stock=[2,3,4],amount=400,cap=None))
        choices=compare(c);by_policy={r['policy']:r for r in choices['policies']}
        self.assertEqual(by_policy['reserve-large']['use'],[0,1,1]);self.assertEqual(by_policy['fewest-large']['use'],[1,0,0])
        c['inputs']['cap']=1;self.assertEqual(compare(c)['distinct_choices'],1)
        c['inputs']['amount']=450;self.assertEqual(compare(c)['distinct_choices'],0)
