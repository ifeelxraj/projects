import unittest
from itertools import permutations

from slotfind.slot_finder_calendar_reader import Booking
from slotfind.slot_finder_quorum import options
from slotfind.slot_finder_schedule import prepare
from slotfind.slot_finder_time_ranges import Span


class NestedRoomHolds(unittest.TestCase):
    def test_order_duplicate_rows_and_inner_cancellation_do_not_change_room_identity(self):
        window = [Span(600, 660)]
        outer = Booking('A', Span(612, 646))
        source = (outer, Booking('B', Span(615, 631), 'tentative'), Booking('C', Span(600, 660), 'free'))
        extra = (outer, Booking('A', Span(619, 628), 'busy'), Booking('A', Span(619, 628), 'cancelled'))
        for ignore in (False, True):
            base = prepare(window, [], source, before=2, after=3, ignore_tentative=ignore)
            for records in permutations(source):
                for added in (extra, extra[::-1], extra+extra):
                    changed = prepare(window, [], records + added, before=2, after=3, ignore_tentative=ignore)
                    for needed in (1, 2, 3):
                        self.assertEqual(list(options(changed, 9, required=needed, step=3)),
                                         list(options(base, 9, required=needed, step=3)))
            self.assertNotIn('A', base.available_resources(Span(620, 624)))
