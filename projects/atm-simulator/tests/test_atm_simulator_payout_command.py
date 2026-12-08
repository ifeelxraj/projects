from io import StringIO
import json
import unittest
from payout.atm_simulator_payout_command import main


class DrawerCLI(unittest.TestCase):
    def test_sort_by_face_and_decline_exit(self):
        out=StringIO(); args=['600','--cassette','100:4','--cassette','400:2','--cassette','300:3']
        self.assertEqual(main(args,out=out),0)
        r=json.loads(out.getvalue()); self.assertEqual((r['faces'],r['quote']['use']),([400,300,100],[0,2,0]))
        out=StringIO();self.assertEqual(main(args+['--require-ready','--max-notes','1'],out=out),3)
        self.assertEqual(json.loads(out.getvalue())['quote']['outcome'],'note-limit')

    def test_bad_drawer_returns_no_quote(self):
        out,err=StringIO(),StringIO()
        self.assertEqual(main(['10','--cassette','10:2','--cassette','10:1'],out=out,err=err),2)
        self.assertFalse(out.getvalue());self.assertIn('distinct',err.getvalue())
