import unittest

from slotfind.slot_finder_calendar_reader import Booking
from slotfind.slot_finder_quorum import options
from slotfind.slot_finder_schedule import prepare
from slotfind.slot_finder_time_ranges import Span as S


class QuorumStarts(unittest.TestCase):
    def test_relaying_the_room_does_not_satisfy_one_continuous_host(self):
        p = prepare([S(0, 30)], [], [Booking('A', S(0, 15)), Booking('B', S(15, 30))])
        self.assertEqual(list(options(p, 30)), [])
        self.assertEqual([(o.interval.start, o.rooms) for o in options(p, 15)], [(0, ('B',)), (15, ('A',))])

    def test_grid_edges_reentry_split_work_and_manual_blocks(self):
        p = prepare([S(0, 7), S(12, 36), S(1430, 1440)], [S(22, 23)],
                    [Booking('Z', S(5, 6)), Booking('A', S(1, 2), 'cancelled')])
        for duration in (1, 5, 7, 10):
            for needed in (1, 2, 3):
                got = [(o.interval, o.rooms) for o in options(p, duration, required=needed, step=5, anchor=15)]
                expected = []
                for start in range(0, 1441-duration, 5):
                    req = S(start, start+duration)
                    hosts = tuple(p.available_resources(req))
                    if len(hosts) >= needed:
                        expected.append((req, hosts))
                self.assertEqual(got, expected)
        self.assertEqual(list(options(p, 10, required=2, step=5))[-1].interval, S(1430, 1440))

    def test_setup_cleanup_tentative_and_an_empty_resource_selection(self):
        entries = [Booking('East', S(10, 15), 'tentative'), Booking('West', S(0, 5), 'free')]
        for ignore, expected in [(False, [0, 20]), (True, [0, 5, 10, 15, 20])]:
            p = prepare([S(0, 25)], [], entries, before=1, after=1, ignore_tentative=ignore)
            self.assertEqual([o.interval.start for o in options(p, 5, required=2, step=5)], expected)
        self.assertEqual(list(options(prepare([S(0, 24)], [], []), 8)), [])

    def test_invalid_request_fails_even_with_no_rooms(self):
        p = prepare([], [], [])
        for settings in ({'duration': 0}, {'duration': 1, 'step': False}, {'duration': 1, 'required': -1},
                         {'duration': 1441}, {'duration': 1, 'anchor': 1500}):
            with self.assertRaises(ValueError):
                list(options(p, **settings))
