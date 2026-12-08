from types import SimpleNamespace
import unittest
from slotfind.slot_finder_assignment_views import Context
from slotfind.slot_finder_assignment_cases import chapters,Workbook
from slotfind.slot_finder_assignment_why import why


class EdgeExplanation(unittest.TestCase):
    def test_eligible_does_not_mean_selected(self):
        book=Workbook(chapters()['A01']);_,_,b,v,w=book.query(81);ctx=Context(book.record(81),book.chapter,b,v,w)
        r=why(ctx,SimpleNamespace(session='Briefing',room='Annex'));self.assertTrue(r['eligible']);self.assertFalse(r['selected'])
        r=why(ctx,SimpleNamespace(session='Film',room='Booth'));self.assertFalse(r['eligible']);self.assertEqual(r['missing_amenities'],['screen']);self.assertEqual(r['additional_seats_needed'],4)
