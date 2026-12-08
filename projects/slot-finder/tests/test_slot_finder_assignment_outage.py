from types import SimpleNamespace
import unittest
from slotfind.slot_finder_assignment_cases import chapters,Workbook
from slotfind.slot_finder_assignment_views import Context
from slotfind.slot_finder_assignment_outage import outage


class ClosingOneRoom(unittest.TestCase):
    def test_closes_capacity_not_the_entire_queue(self):
        b=Workbook(chapters()['A01']);_,_,brief,v,w=b.query(81);ctx=Context(b.record(81),b.chapter,brief,v,w)
        before=list(brief['rooms'][0]['bookings']);r=outage(ctx,SimpleNamespace(room='Annex'));self.assertEqual(r['lost_places'],1)
        self.assertIn({'session':'Film','was':'Annex','now':None},r['changed_assignments']);self.assertEqual(brief['rooms'][0]['bookings'],before)
        self.assertEqual(outage(ctx,SimpleNamespace(room='Deck'))['lost_places'],0)
