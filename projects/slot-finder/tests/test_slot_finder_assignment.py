import unittest
from slotfind.slot_finder_assignment import solve


class SimultaneousMatching(unittest.TestCase):
    def test_reroute_flexible_session_without_losing_a_specialist(self):
        m=solve(((0,1),(0,)),2)
        self.assertEqual((m.count,m.assigned,m.short_sessions),(2,(1,0),()))

    def test_dirty_tie_and_hall_witness(self):
        m=solve(((0,1),(0,1),(0,1),(2,)),4)
        self.assertEqual(m.assigned,(0,1,None,2));self.assertEqual(m.short_sessions,(0,1,2));self.assertEqual(m.short_rooms,(0,1))
        self.assertEqual(solve(((),()),0).short_sessions,(0,1))
        self.assertEqual(solve((),3).count,0)

    def test_bad_indices_not_silently_removed(self):
        for edges in (((0,0),),((1,0),),((False,),),((2,),)):
            with self.assertRaises(ValueError):solve(edges,2)
