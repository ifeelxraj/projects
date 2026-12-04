from fractions import Fraction
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from signal_school_audit import amount

class Boundaries(unittest.TestCase):
    def test_equality_and_fractional_failures(self):
        self.assertEqual(amount("contrast",[400,50]),450)
        self.assertLess(amount("contrast",[399,50]),450)
        self.assertEqual(amount("pct",[2,3]),Fraction(200,3))
        self.assertEqual(amount("overlap",[4,10,10,18]),0)
        for op,row in [("net",[1,2]),("contrast",[1,2]),("pct",[1,0]),("ratio",[True,2]),("max",[-1,1])]:
            with self.subTest(op=op),self.assertRaises(ValueError): amount(op,row)
