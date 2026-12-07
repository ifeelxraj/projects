import unittest
from slotfind.slot_finder_quorum_sheet import sheet
from slotfind.slot_finder_quorum_clinic import Day


class PrintableEvidence(unittest.TestCase):
    def test_printable_sheet_keeps_room_and_title_as_text(self):
        s = dict(title='Set <A>',question='Which rooms?',pivot='Move one hold.',windows=[['01:00','01:30']],
                 manual=[],step=5,anchor='01:00',durations=[5,10,15,30],bookings=[
                    [n,'01:00','01:30','free',0,0] for n in ('<West>', 'East', 'South', 'North')])
        d = Day(s,0,'strict')
        expected, starts = d.evaluate(15,2)
        c = {'id':'Q00-0001','inputs':{'required':2,'duration':15,'policy':'strict','delay':0},'expected':expected}
        html = sheet(s,c,d,starts)
        self.assertIn('Set &lt;A&gt;',html)
        self.assertIn('&lt;West&gt;',html)
        self.assertIn('4 qualifying starts',html)
        self.assertIn("default-src 'none'",html)
        self.assertNotIn('<script',html)
        self.assertNotIn('<West>',html)
