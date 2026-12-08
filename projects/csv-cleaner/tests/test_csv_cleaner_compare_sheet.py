from copy import deepcopy
import unittest
from csvclean.csv_cleaner_compare_sheet import sheet
from csvclean.csv_cleaner_reconcile_cases import Pair
from test_csv_cleaner_reconcile_cases import SAMPLE


class PrintableEvidence(unittest.TestCase):
    def test_text_is_escaped_and_unpaired_copies_are_explicit(self):
        s=deepcopy(SAMPLE);s['title']='Set <X>';s['revision'][1]='<tone>'
        p=Pair(s,'restate','snapshot');r,e=p.run('ledger','literal');c={'id':'C00-TEST','expected':e,
            'inputs':dict(edit='restate',delivery='snapshot',view='ledger',policy='literal')}
        html=sheet(c,p,r); self.assertIn('Set &lt;X&gt;',html);self.assertIn('&lt;tone&gt;',html)
        self.assertNotIn('<tone>',html);self.assertIn("default-src 'none'",html);self.assertNotIn('<script',html)
        self.assertIn('unpaired · Matched copies: 1',html)
