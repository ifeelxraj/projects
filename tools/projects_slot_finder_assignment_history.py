#!/usr/bin/env python3
"""Audit real, linear allocation-case appends. START is exclusive; HEAD is the last original."""

import argparse
import json
from pathlib import Path
import re
import subprocess
import sys
if __package__:
    from .projects_fixture_history import audit_series,require
else:
    from projects_fixture_history import audit_series,require

ROOT=Path(__file__).resolve().parents[1]
SHELF='projects/slot-finder/examples/allocation/'
TITLE=re.compile(r'test\(slot-allocation\): (A[0-9]{2})-([0-9]{4}) ([a-z0-9-]+), minute [0-9]+ for [0-9]+, [a-z-]+ / [a-z]+')


def compact(obj):return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)


def contract(title,stats):
    case=any(len(f)==3 and f[2].startswith(SHELF) and f[2].endswith('.jsonl') for f in stats)
    m=TITLE.fullmatch(title);require(case==bool(m),'Title and actual file type differ: '+title)
    if not case:return None
    code,num,slug=m.groups();n=int(num);require(1<=int(code[1:])<=51 and 1<=n<=980,'Unexpected sitting or case number')
    path=f'{SHELF}{code.lower()}-{slug}/slot_finder_assignment_{(n-1)//70+1:03}.jsonl'
    require(stats==[['1','0',path]],'Expected exactly one new allocation in '+path)
    return code,n,path


def index(v):return type(v) is int and 0<=v<32

def sorted_indices(row):return type(row) is list and all(index(v) for v in row) and row==sorted(set(row))


def added(lines,case):
    code,n,path=case;j=(n-1)%70
    require([r for r in lines if r.startswith('+++ ')]==['+++ b/'+path],'Wrong patch destination')
    hunks=[r for r in lines if r.startswith('@@ ')];require(len(hunks)==1 and re.fullmatch(fr'@@ -{j},0 \+{j+1}(?:,1)? @@.*',hunks[0]),'Not an in-order append')
    additions=[r[1:] for r in lines if r.startswith('+') and not r.startswith('+++ ')];require(len(additions)==1,'Expected one new JSON record')
    raw=additions[0];r=json.loads(raw);require(raw==compact(r) and set(r)=={'id','inputs','expected'} and r['id']==f'{code}-{n:04}','Wrong identity or noncanonical bytes')
    i,e=r['inputs'],r['expected'];require(set(i)=={'chapter','start','duration','demand','policy','problem_sha256'} and i['chapter']==code and type(i['start']) is int and type(i['duration']) is int and 0<=i['start']<i['start']+i['duration']<=1440 and re.fullmatch('[0-9a-f]{64}',i['problem_sha256']),'Bad physical problem signature or interval')
    require(i['demand'] in ('listed','larger','equipped','standby','one-away') and i['policy'] in ('strict','confirmed','setup','reset'),'Unknown input mode')
    require(set(e)=={'eligible','chosen','seated','short_sessions','short_rooms'},'Incomplete assignment evidence')
    edges,chosen=e['eligible'],e['chosen'];require(1<=len(edges)==len(chosen)<=32 and all(sorted_indices(row) for row in edges),'Invalid eligibility rows')
    used=[v for v in chosen if v is not None];require(type(e['seated']) is int and len(used)==len(set(used))==e['seated'] and all(v is None or (index(v) and v in row) for v,row in zip(chosen,edges)),'Not a distinct eligible-room placement')
    sessions,rooms=e['short_sessions'],e['short_rooms'];require(sorted_indices(sessions) and sorted_indices(rooms) and all(v<len(edges) for v in sessions),'Bad witness indices')
    require(rooms==sorted({j for v in sessions for j in edges[v]}) and len(sessions)-len(rooms)==len(edges)-len(used) and (len(used)!=len(edges) or not sessions),'Shortage certificate does not prove the reported maximum')
    return raw+'\n',i['problem_sha256']


def audit(repo,start,end,**options):
    return audit_series(repo,start,end,shelf=SHELF,contract=contract,added=added,
                        sizes={f'A{j:02}':980 for j in range(1,52)},span=70,**options)


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('start');p.add_argument('head');p.add_argument('--repo',type=Path,default=ROOT)
    p.add_argument('--day');p.add_argument('--offset');p.add_argument('--expect-originals',type=int);p.add_argument('--complete',action='store_true');a=p.parse_args()
    try:print(json.dumps(audit(a.repo,a.start,a.head,day=a.day,offset=a.offset,expected=a.expect_originals,complete=a.complete),indent=2))
    except (ValueError,TypeError,KeyError,OSError,subprocess.CalledProcessError) as exc:
        print('History not verified: '+str(exc),file=sys.stderr);return 1
    return 0


if __name__=='__main__':sys.exit(main())
