#!/usr/bin/env python3
"""Audit a CSV comparison delivery from raw Git changes. START is exclusive and HEAD is its last original."""

import argparse
import json
from pathlib import Path
import re
import subprocess
import sys

if __package__:
    from .projects_fixture_history import audit_series, require
else:
    from projects_fixture_history import audit_series, require

ROOT=Path(__file__).resolve().parents[1]
SHELF='projects/csv-cleaner/examples/reconcile/'
TITLE=re.compile(r'test\(csv-cleaner\): (C[0-9]{2})-([0-9]{4}) ([a-z0-9-]+), .+')


def contract(title,stats):
    data=any(len(r)==3 and r[2].startswith(SHELF) and r[2].endswith('.jsonl') for r in stats)
    m=TITLE.fullmatch(title)
    require(data==bool(m),'Subject/path mismatch: '+title)
    if not data:return None
    code,digits,slug=m.groups();n=int(digits)
    require(1<=int(code[1:])<=26 and 1<=n<=960,'Outside the comparison collection')
    path=f'{SHELF}{code.lower()}-{slug}/csv_cleaner_comparison_{(n-1)//64+1:03}.jsonl'
    require(stats==[['1','0',path]],'Expected one real added row in '+path)
    return code,n,path


def added(lines,case):
    code,n,path=case; j=(n-1)%64
    require([r for r in lines if r.startswith('+++ ')]==['+++ b/'+path],'Wrong patch destination')
    hs=[r for r in lines if r.startswith('@@ ')]
    require(len(hs)==1 and re.fullmatch(fr'@@ -{j},0 \+{j+1}(?:,1)? @@.*',hs[0]),'Not an in-order append')
    raw=[r[1:] for r in lines if r.startswith('+') and not r.startswith('+++ ')]
    require(len(raw)==1,'Expected one added JSON line')
    c=json.loads(raw[0]); dump=lambda x:json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)
    require(raw[0]==dump(c) and set(c)=={'id','inputs','expected'} and c['id']==f'{code}-{n:04}', 'Incorrect record ID or noncanonical bytes')
    i,e=c['inputs'],c['expected'];require(set(i)=={'chapter','edit','delivery','view','policy'} and i['chapter']==code and all(isinstance(v,str) and v for v in i.values()),'Missing comparison inputs')
    counts=('matched','before_only','after_only','different_keys');require(set(e)==set(counts)|{'groups_sha256','first'} and all(type(e[k]) is int and e[k]>=0 for k in counts) and re.fullmatch('[0-9a-f]{64}',e['groups_sha256']),'Invalid occurrence evidence')
    require((e['first'] is None)==(e['different_keys']==0), 'First difference and difference count disagree')
    return raw[0]+'\n',dump(i)


def audit(repo,start,end,**options):
    return audit_series(repo,start,end,shelf=SHELF,contract=contract,added=added,
                        sizes={f'C{i:02}':960 for i in range(1,27)},span=64,**options)


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('start');p.add_argument('head')
    p.add_argument('--repo',type=Path,default=ROOT);p.add_argument('--day');p.add_argument('--offset')
    p.add_argument('--expect-originals',type=int);p.add_argument('--complete',action='store_true');a=p.parse_args()
    try:print(json.dumps(audit(a.repo,a.start,a.head,day=a.day,offset=a.offset,expected=a.expect_originals,complete=a.complete),indent=2))
    except (ValueError,KeyError,TypeError,OSError,subprocess.CalledProcessError) as exc:
        print('History not verified: '+str(exc),file=sys.stderr);return 1
    return 0


if __name__=='__main__':
    sys.exit(main())
