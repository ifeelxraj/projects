from copy import deepcopy
import unittest
from slotfind.slot_finder_assignment_cases import chapters,Workbook
from slotfind.slot_finder_assignment_views import Context
from slotfind.slot_finder_assignment_receipt import receipt,verify


class AssignmentReceipts(unittest.TestCase):
    def test_status_and_arguments_are_data_not_instructions(self):
        b=Workbook(chapters()['A01']);_,_,brief,v,w=b.query(81);ctx=Context(b.record(81),b.chapter,brief,v,w);doc=receipt(ctx)
        def replay(ident):self.assertEqual(ident,'A01-0081');return ctx
        self.assertTrue(verify(doc,replay)['reproduced'])
        for field,value in [('status',False),('arguments',['ignored']),('seated',99)]:
            bad=deepcopy(doc);bad[field]=value
            with self.assertRaises(ValueError):verify(bad,replay)
