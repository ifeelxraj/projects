import unittest
from payout.atm_simulator_payout_cases import exhaustive
from payout.atm_simulator_payout import Drawer
from payout.atm_simulator_payout_near import minimum_lengths, neighbors


class NearbyAmounts(unittest.TestCase):
    def test_shortest_lengths_match_every_whole_vector(self):
        d=Drawer((15,9,4),(2,3,2));self.assertEqual(minimum_lengths(d),{v:min(map(sum,plans)) for v,plans in exhaustive(d.faces,d.counts).items()})
    def test_strict_positive_neighbors_and_no_silent_partial(self):
        c=dict(id='P00-0001',inputs=dict(faces=[20,5],stock=[1,2],amount=7,cap=1,policy='fewest-large'),expected={'outcome':'no-exact-mix'})
        r=neighbors(c);self.assertEqual((r['below']['amount_cents'],r['above']['amount_cents']),(5,20))
        c['inputs']['amount']=5;self.assertIsNone(neighbors(c)['below'])
        c['inputs']['cap']=0;r=neighbors(c);self.assertIsNone(r['below']);self.assertIsNone(r['above'])
