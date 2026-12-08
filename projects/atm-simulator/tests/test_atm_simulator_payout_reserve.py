from io import StringIO
import json
import unittest
from payout.atm_simulator_payout_command import main


class ProtectedFloat(unittest.TestCase):
    args=['600','--cassette','300:2','--cassette','100:4','--hold','300:1']
    def test_hard_floor_changes_the_chosen_vector_and_reconciles_on_hand(self):
        out=StringIO(); self.assertEqual(main(self.args,out=out),0);r=json.loads(out.getvalue())
        self.assertEqual((r['held'],r['spendable'],r['quote']['use'],r['quote']['left']),([1,0],[1,4],[1,3],[1,1]))
        out=StringIO();self.assertEqual(main(self.args+['--max-notes','2','--require-ready'],out=out),3)
        self.assertEqual(json.loads(out.getvalue())['quote']['left'],[2,4])
    def test_refuses_duplicate_unknown_and_excessive_holds(self):
        for hold in ('300:0','50:1','100:5'):
            out=StringIO();self.assertEqual(main(self.args+['--hold',hold],out=out,err=StringIO()),2);self.assertFalse(out.getvalue())
