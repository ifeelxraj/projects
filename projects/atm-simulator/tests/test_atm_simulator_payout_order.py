import unittest
from payout.atm_simulator_payout import Drawer
from payout.atm_simulator_payout_queue import compare_order


class ServiceOrder(unittest.TestCase):
    def test_reverse_can_serve_more_but_never_reuses_spent_float(self):
        r=compare_order(Drawer((400,300,100),(1,2,2)),[200,100,500]);self.assertEqual(r['served_delta'],1)
        self.assertEqual((r['forward']['served'],r['reverse']['served']),(1,2))
        self.assertEqual(r['changed_request_numbers'],[1,2,3]);self.assertEqual(r['reverse_original_order'],[3,2,1])
    def test_equal_amounts_keep_their_original_request_numbers(self):
        r=compare_order(Drawer((100,),(1,)),[100,100]);self.assertEqual(r['served_delta'],0)
        self.assertEqual(r['changed_request_numbers'],[1,2])
