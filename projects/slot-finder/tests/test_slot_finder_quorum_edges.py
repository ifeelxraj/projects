import unittest

from slotfind.slot_finder_calendar_reader import Booking
from slotfind.slot_finder_quorum import options
from slotfind.slot_finder_schedule import prepare
from slotfind.slot_finder_time_ranges import Span


class LocalDayEdges(unittest.TestCase):
    def test_an_exact_full_day_can_fit_but_one_busy_minute_excludes_its_room(self):
        day = Span(0, 1440)
        entries = [Booking('Morning', Span(0, 1)), Booking('Evening', Span(1439,1440)),
                   Booking('Clear', day, 'free'), Booking('Released', day, 'cancelled')]
        p = prepare([day], [], entries, before=8, after=9)
        result = list(options(p, 1440, required=2, anchor=1440, step=1440))
        self.assertEqual([(o.interval, o.rooms) for o in result], [(day, ('Clear', 'Released'))])
        self.assertFalse(list(options(p, 1440, required=3)))
        self.assertFalse(list(options(p, 1440, required=1, anchor=1, step=1440)))

    def test_clamping_at_midnight_does_not_block_the_other_end_of_the_day(self):
        entries = [Booking('Early',Span(0,3)),Booking('Late',Span(1435,1440))]
        p = prepare([Span(0,10), Span(1430,1440)], [], entries, before=5, after=7)
        result = list(options(p, 10, step=10))
        self.assertEqual([(o.interval.start,o.rooms) for o in result], [(0,('Late',)),(1430,('Early',))])
