"""A fictional replay kit: two exact inputs and a transparent argument list, no executable."""

import hashlib
import json
from pathlib import Path

from .csv_cleaner_reconcile_cases import POLICIES

NAMES = ('before.csv', 'after.csv')
DELIMITER_NAME = {',':'comma', ';':'semicolon', '\t':'tab', '|':'pipe'}


def export_files(case, pair, result):
    left,right = (t.encode('utf-8') for t in (pair.before,pair.after))
    args=['compare',*NAMES]
    for name in result.keys:args.extend(['--key',name])
    for name in result.values:args.extend(['--value',name])
    kr,vr=POLICIES[case['inputs']['policy']]
    args.extend(['--key-mode',kr,'--value-mode',vr,'--before-delimiter',DELIMITER_NAME[pair.formats[0][0]],
                 '--after-delimiter',DELIMITER_NAME[pair.formats[1][0]]])
    manifest={'case':case['id'],'format':'CSV Cleaner replay inputs v1','arguments':args,
              'files':{n:hashlib.sha256(b).hexdigest() for n,b in zip(NAMES,(left,right))},
              'expected_summary':result.summary}
    return {NAMES[0]:left, NAMES[1]:right, 'manifest.json':(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n').encode()}


def export_pair(directory, files):
    """Never merge into an existing directory or replace another output file."""
    dest=Path(directory);dest.mkdir()
    for name in (*NAMES,'manifest.json'):
        with (dest/name).open('xb') as f:f.write(files[name])
