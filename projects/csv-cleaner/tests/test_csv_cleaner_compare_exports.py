import hashlib
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from csvclean.csv_cleaner_compare_exports import export_files,export_pair
from csvclean.csv_cleaner_reconcile_cases import Pair
from test_csv_cleaner_reconcile_cases import SAMPLE


class ReproducibleInputs(unittest.TestCase):
    def test_files_reproduce_in_the_real_command_even_from_a_different_directory(self):
        p=Pair(SAMPLE,'restate','resend'); r,_=p.run('line','fold-keys')
        files=export_files({'id':'C00-test','inputs':{'policy':'fold-keys'}},p,r)
        with TemporaryDirectory() as tmp:
            folder=Path(tmp)/'new export';export_pair(folder,files)
            with self.assertRaises(FileExistsError):export_pair(folder,files)
            m=json.loads((folder/'manifest.json').read_bytes())
            for name,sha in m['files'].items():self.assertEqual(hashlib.sha256((folder/name).read_bytes()).hexdigest(),sha)
            launcher=Path(__file__).resolve().parents[1]/'csv-cleaner'
            cmd=subprocess.run([sys.executable,str(launcher),*m['arguments']],cwd=folder,capture_output=True,check=True)
            self.assertEqual(json.loads(cmd.stdout)['summary'],m['expected_summary'])
