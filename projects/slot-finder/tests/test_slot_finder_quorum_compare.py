import unittest
from slotfind.slot_finder_quorum_compare import compare


class PolicyComparison(unittest.TestCase):
    def result(self, policy, rows, **changes):
        inputs = dict(chapter='Q00', delay=0, duration=15, required=1, policy=policy)
        inputs.update(changes)
        return None, {'id': policy, 'inputs': inputs}, None, rows

    def test_lost_gained_and_same_start_with_a_different_host_list(self):
        before = self.result('strict', [(0, ('A',)), (15, ('A', 'B')), (30, ('C',))])
        after = self.result('setup', [(15, ('B',)), (30, ('C',)), (45, ('D',))])
        delta = compare(before, after)
        self.assertEqual(delta['lost'], [{'start': '00:00', 'rooms': ['A']}])
        self.assertEqual(delta['gained'], [{'start': '00:45', 'rooms': ['D']}])
        self.assertEqual(delta['changed_rooms'], [{'start': '00:15', 'before': ['A','B'], 'after': ['B']}])
        self.assertEqual(delta['identical_options'], 1)
        with self.assertRaisesRegex(ValueError, 'same chapter'):
            compare(before, self.result('setup', [], duration=30))
