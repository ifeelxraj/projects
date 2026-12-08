import unittest
from payout.atm_simulator_payout import Drawer, quote


class Payout(unittest.TestCase):
    def test_greedy_can_use_more_notes(self):
        d = Drawer((400,300,100), (2,3,4))
        r = quote(d,600)
        self.assertEqual((r['use'],r['left'],r['minimum_notes']), ([0,2,0],[2,1,4],2))
        self.assertEqual(r['exact_plans'],3)
        self.assertEqual(quote(d,600,cap=1)['outcome'],'note-limit')
        self.assertEqual(d.counts,(2,3,4))

    def test_tie_policy_and_declines(self):
        d = Drawer((500,300,100), (1,2,2))
        self.assertEqual(quote(d,600)['use'],[1,0,1])
        self.assertEqual(quote(d,600,policy='reserve-large')['use'],[0,2,0])
        self.assertEqual(quote(d,650)['outcome'],'no-exact-mix')
        self.assertEqual(quote(d,1400)['outcome'],'short-stock')
        self.assertEqual(quote(d,500,cap=0)['left'],[1,2,2])

    def test_validation_and_single_cassette(self):
        self.assertEqual(quote(Drawer((25,), (12,)),300)['use'],[12])
        for faces,counts in [((5,5),(1,1)),((1,5),(1,1)),((9,),(True,)),((0,),(1,)),((1,),(13,))]:
            with self.assertRaises(ValueError): Drawer(faces,counts)
        for amount in (-1,0,1.5,True):
            with self.assertRaises(ValueError): quote(Drawer((25,), (2,)), amount)
