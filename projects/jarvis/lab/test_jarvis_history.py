import json
import unittest
from jarvis_history import check_append


class CasePatches(unittest.TestCase):
    title = 'test(jarvis-focus): J01-0099 launch-review-listed, block 10m, cutoff +6, estimate +0, high'
    path = 'projects/jarvis/examples/focus-lab/j01-launch-review-listed/jarvis_focus_002.jsonl'

    def check(self, mutate=None, hunk='@@ -0,0 +1 @@'):
        doc={'id':'J01-0099','input':{'minutes':10,'shift':6,'extra':0,'urgency':'high','physical':'a'*64},'expected':{'ids':[3],'used':9,'points':5,'optima':1,'feasible':3}}
        if mutate:mutate(doc)
        patch='+++ b/'+self.path+'\n'+hunk+'\n+'+json.dumps(doc,separators=(',',':'))+'\n'
        return check_append(self.title,[['1','0',self.path]],patch)

    def test_shard_boundary_and_noncase(self):
        self.assertEqual(self.check()[0:2],('J01',99));self.assertIsNone(check_append('docs: real guide',[['10','0','guide.md']],'guide'))

    def test_ordinal_duplicate_schedule_and_wrong_patch_position(self):
        for f in (lambda d:d['input'].update(shift=0),lambda d:d['expected'].update(ids=[3,3])):
            with self.assertRaises(ValueError):self.check(f)
        with self.assertRaises(ValueError):self.check(hunk='@@ -8,0 +9 @@')
