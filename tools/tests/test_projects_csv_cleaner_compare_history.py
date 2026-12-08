import json
import unittest
from tools.projects_csv_cleaner_compare_history import contract,added


class ComparisonHistory(unittest.TestCase):
    title='test(csv-cleaner): C17-0960 casefold-street, arrival / overlap, annotated / fold-both'
    path='projects/csv-cleaner/examples/reconcile/c17-casefold-street/csv_cleaner_comparison_015.jsonl'

    def test_shortcuts_cannot_count_as_an_original_fixture(self):
        files=[['1','0',self.path]]
        self.assertEqual(contract(self.title,files),('C17',960,self.path))
        for title,stats in [(self.title.replace('0960','0961'),files),(self.title,[['0','0',self.path]]),
                ('docs: count without a case',files),(self.title,files+[['1','0','README.md']])]:
            with self.assertRaises(ValueError):contract(title,stats)

    def test_last_row_needs_its_append_and_precise_expected_witness(self):
        c={'id':'C17-0960','inputs':dict(chapter='C17',edit='arrival',delivery='overlap',view='annotated',policy='fold-both'),
           'expected':dict(matched=3,before_only=0,after_only=0,different_keys=0,first=None,groups_sha256='3'*64)}
        raw=json.dumps(c,sort_keys=True,separators=(',',':'));case=('C17',960,self.path)
        patch=['+++ b/'+self.path,'@@ -63,0 +64 @@','+'+raw]
        self.assertEqual(added(patch,case)[0],raw+'\n')
        for bad in (patch+['+'+raw],patch[:1]+['@@ -62,0 +63 @@',patch[2]],patch[:2]+[patch[2].replace('0960','0959')],
                    patch[:2]+[patch[2].replace('"different_keys":0','"different_keys":2')]):
            with self.assertRaises(ValueError):added(bad,case)
