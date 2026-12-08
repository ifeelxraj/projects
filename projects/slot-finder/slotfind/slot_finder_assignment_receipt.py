"""A replayable fictional result, not a reservation, priority decision or signed credential."""

import json
from hashlib import sha256
from .slot_finder_assignment_cases import compact,digest
from .slot_finder_assignment_export import files

FORMAT='Slot Finder allocation receipt v1'


def receipt(ctx,args=None):
    parts=files(ctx);m=json.loads(parts['manifest.json']);r=m['allocation']
    return {'format':FORMAT,'id':ctx.case['id'],'inputs':ctx.case['inputs'],'brief_sha256':m['brief_sha256'],
            'case_sha256':digest(ctx.case),'arguments':m['arguments'],'status':m['status'],
            'seated':r['seated'],'requested':r['requested'],'assignment_sha256':digest(r['assignments']),'shortage':r['shortage']}


def verify(candidate,resolve):
    if not isinstance(candidate,dict) or candidate.get('format')!=FORMAT or not isinstance(candidate.get('id'),str):
        raise ValueError('not a room assignment receipt')
    expected=receipt(resolve(candidate['id']))
    if compact(candidate)!=compact(expected):raise ValueError('receipt differs from locally reproduced allocation')
    return {'id':expected['id'],'reproduced':True,'case_sha256':expected['case_sha256']}
