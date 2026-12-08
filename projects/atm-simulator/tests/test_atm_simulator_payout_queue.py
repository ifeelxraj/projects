import unittest
from payout.atm_simulator_payout import Drawer
from payout.atm_simulator_payout_queue import serve


class LocalQueue(unittest.TestCase):
    def test_refusal_in_the_middle_preserves_value_and_later_service(self):
        d=Drawer((400,300,100),(1,2,2));r=serve(d,[600,350,500]);self.assertEqual(d.counts,(1,2,2))
        self.assertEqual([v['quote']['outcome'] for v in r['requests']],['ready','no-exact-mix','ready'])
        self.assertEqual((r['served'],r['declined'],r['paid_cents'],r['closing']),(2,1,1100,[0,0,1]))
        self.assertEqual(r['requests'][2]['before'],r['requests'][1]['before'])
    def test_rejects_invalid_queue_whole(self):
        d=Drawer((25,),(3,))
        for seq in ([],[25,0],[25]*251):
            with self.assertRaises(ValueError):serve(d,seq)
        self.assertEqual(d.counts,(3,))
