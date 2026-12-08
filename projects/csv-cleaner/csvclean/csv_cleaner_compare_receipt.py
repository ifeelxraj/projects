"""Reproducibility receipts for published fictional cases, not signatures or live-file instructions."""

import hashlib
import json
import os
from pathlib import Path
import stat

from .csv_cleaner_reconcile_cases import compact

LIMIT = 32768


def receipt(case,pair,result):
    return {'format':'CSV Cleaner comparison receipt v1','case':case['id'],'inputs':case['inputs'],
            'source_sha256':{'before':hashlib.sha256(pair.before.encode()).hexdigest(),
                             'after':hashlib.sha256(pair.after.encode()).hexdigest()},
            'evidence':case['expected'],'summary':result.summary}


def _object(pairs):
    d={}
    for k,v in pairs:
        if k in d:raise ValueError('duplicate JSON key in receipt')
        d[k]=v
    return d


def load_receipt(path):
    p=Path(path)
    if not stat.S_ISREG(p.stat().st_mode):raise ValueError('choose a regular receipt file')
    with p.open('rb') as f:
        s=os.fstat(f.fileno())
        if not stat.S_ISREG(s.st_mode) or s.st_size>LIMIT:raise ValueError('choose a regular receipt up to 32 KiB')
        raw=f.read(LIMIT+1)
    if len(raw)>LIMIT:raise ValueError('receipt exceeds 32 KiB')
    return json.loads(raw.decode('utf-8'),object_pairs_hook=_object)


def verify(candidate,books,replay):
    if not isinstance(candidate,dict) or candidate.get('format')!='CSV Cleaner comparison receipt v1' or not isinstance(candidate.get('case'),str):
        raise ValueError('not a CSV Cleaner comparison receipt')
    c,p,r=replay(books,candidate['case'])
    # Compare canonical JSON bytes: JSON booleans are not integers, unlike Python bools.
    if compact(receipt(c,p,r))!=compact(candidate):raise ValueError('receipt differs from the checked local case')
    return {'case':c['id'],'reproduced':True,'groups_sha256':c['expected']['groups_sha256']}
