from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from payout.atm_simulator_payout_cases import record
from payout.atm_simulator_payout_receipt import LIMIT,read_receipt,receipt,verify
from test_atm_simulator_payout_cases import SAMPLE


class ReceiptEvidence(unittest.TestCase):
    def test_refusal_remains_a_zero_payout_and_no_arguments_are_executed(self):
        case=record(dict(SAMPLE,cap=1),2);doc=receipt(case);again=lambda books,ident:(case,SAMPLE)
        self.assertEqual(doc['status'],3);self.assertEqual(doc['opening_cents'],doc['closing_cents']);self.assertTrue(verify(doc,{},again)['reproduced'])
        for key,val in [('hypothetical_payout_cents',False),('arguments',['not executed']),('status',0)]:
            bad=deepcopy(doc);bad[key]=val
            with self.assertRaises(ValueError):verify(bad,{},again)
    def test_rejects_duplicate_fields_and_oversize_input(self):
        with TemporaryDirectory() as temp:
            p=Path(temp)/'receipt.json'
            for data in (b'{"case":1,"case":1}',b' '*(LIMIT+1)):
                p.write_bytes(data)
                with self.assertRaises(ValueError):read_receipt(p)
