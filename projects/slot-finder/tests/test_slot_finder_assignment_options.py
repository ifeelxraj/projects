import unittest
from slotfind.slot_finder_assignment_options import possibilities


class OtherOptima(unittest.TestCase):
    def test_locally_eligible_edge_can_cost_a_session(self):
        self.assertEqual(possibilities(((0,1),(0,)),2,2),[([1],False),([0],False)])
    def test_unseated_session_can_have_a_maximum_room(self):
        self.assertEqual(possibilities(((0,),(0,),()),1,1),[([0],True),([0],True),([],True)])
