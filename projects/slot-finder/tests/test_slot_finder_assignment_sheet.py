from dataclasses import replace
import unittest
from slotfind.slot_finder_assignment_cases import chapters,Workbook
from slotfind.slot_finder_assignment_views import Context
from slotfind.slot_finder_assignment_sheet import sheet


class ReadableSheet(unittest.TestCase):
    def test_title_escaped_and_actual_assignments_shown(self):
        b=Workbook(chapters()['A01']);_,_,brief,v,w=b.query(81);ch=replace(b.chapter,card=dict(b.chapter.card,title='Room <B>'))
        html=sheet(Context(b.record(81),ch,brief,v,w));self.assertIn('Room &lt;B&gt;',html);self.assertNotIn('Room <B>',html);self.assertNotIn('<script',html)
        self.assertIn('3 of 3 sessions placed',html);self.assertIn('<dd>Booth</dd>',html);self.assertIn("default-src 'none'",html)
