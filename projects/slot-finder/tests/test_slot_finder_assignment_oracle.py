from itertools import product
import unittest
from slotfind.slot_finder_assignment import solve
from slotfind.slot_finder_assignment_oracle import enumerate_optimum,reference
from slotfind.slot_finder_venue import allocation,parse,evidence
from slotfind.slot_finder_time_ranges import Span
from test_slot_finder_venue import BRIEF


class OracleAgreement(unittest.TestCase):
    def test_every_small_three_by_three_graph(self):
        subsets=[tuple(r for r in range(3) if mask>>r&1) for mask in range(8)]
        for edges in product(subsets,repeat=3):
            m=solve(edges,3);self.assertEqual((m.assigned,m.count,m.short_sessions,m.short_rooms),enumerate_optimum(edges,3))
    def test_separate_calendar_and_output_paths(self):
        v=parse(BRIEF)
        for policy in ('strict','confirmed','setup','reset'):
            for t in (535,540,595,600,620,628):
                self.assertEqual(evidence(*allocation(v,Span(t,t+10),policy)),reference(BRIEF,t,t+10,policy))
