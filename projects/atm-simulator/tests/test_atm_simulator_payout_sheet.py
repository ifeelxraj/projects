import unittest
from payout.atm_simulator_payout_cases import record
from payout.atm_simulator_payout_sheet import sheet
from test_atm_simulator_payout_cases import SAMPLE


class DrawerSheet(unittest.TestCase):
    def test_title_is_text_and_decline_is_not_empty_inventory(self):
        s=dict(SAMPLE,title='Box <A>',cap=1);r=record(s,2);html=sheet(r,s)
        self.assertIn('Box &lt;A&gt;',html);self.assertNotIn('Box <A>',html);self.assertNotIn('<script',html)
        self.assertIn('note-limit',html);self.assertIn('default-src',html);self.assertIn('<td>2</td><td>0</td><td>2</td>',html)
