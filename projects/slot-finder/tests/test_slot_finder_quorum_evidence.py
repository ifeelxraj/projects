import unittest

from slotfind.slot_finder_quorum_clinic import Day
from slotfind.slot_finder_quorum_evidence import explain_start


class StartEvidence(unittest.TestCase):
    spec = dict(windows=[['09:00','10:00']], manual=[['09:45','09:50']], step=5, anchor='09:00',
                durations=[5,10,15,30], bookings=[['A','09:00','09:15','busy',0,0],
                ['B','09:15','09:30','busy',0,0],['C','09:00','10:00','free',0,0],
                ['D','09:00','10:00','tentative',0,0]])

    def test_rotation_is_different_from_an_actual_headcount_shortage(self):
        d = Day(self.spec, 0, 'strict')
        r = explain_start(d,540,30,2)
        self.assertEqual((r['status'], r['continuous_rooms'], r['minimum_simultaneous_rooms']), ('room-relay',['C'],2))
        self.assertEqual(explain_start(d,585,5,1)['status'],'insufficient-rooms')
        self.assertEqual(explain_start(d,541,5,1)['status'],'off-grid')
        self.assertEqual(explain_start(d,539,5,1)['status'],'outside-work')
        self.assertEqual(explain_start(Day(self.spec,0,'confirmed'),540,30,2)['status'],'qualifies')
        with self.assertRaisesRegex(ValueError, 'after 24:00'):
            explain_start(d,1439,5,1)
