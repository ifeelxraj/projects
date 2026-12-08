#!/usr/bin/env python3
"""Audit historical payout fixtures. START is exclusive; HEAD is the last original, not its merge."""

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
SHELF='projects/atm-simulator/examples/payout/'
TITLE=re.compile(r'test\(atm-simulator\): (P[0-9]{2})-([0-9]{4}) ([a-z0-9-]+), [0-9]+c / [a-z-]+, (?:reserve-(?:small|large)|fewest-(?:small|large)) / (?:open|[0-9]+-note)')


def compact(x):
    return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',', ':'),allow_nan=False)


def contract(title,stats):
    is_record=any(len(r)==3 and r[2].startswith(SHELF) and r[2].endswith('.jsonl') for r in stats)
    m=TITLE.fullmatch(title);require(is_record==bool(m),'Subject/path mismatch: '+title)
    if not is_record:return None
    code,num,slug=m.groups();n=int(num)
    require(1<=int(code[1:])<=32 and 1<=n<=936,'Unknown drawer coordinate')
    path=f'{SHELF}{code.lower()}-{slug}/atm_simulator_payout_{(n-1)//72+1:03}.jsonl'
    require(stats==[['1','0',path]],'Expected precisely one added case in '+path)
    return code,n,path


def added(lines,case):
    code,n,path=case;index=(n-1)%72
    require([r for r in lines if r.startswith('+++ ')]==['+++ b/'+path],'Different patch destination')
    hunks=[r for r in lines if r.startswith('@@ ')]
    require(len(hunks)==1 and re.fullmatch(fr'@@ -{index},0 \+{index+1}(?:,1)? @@.*',hunks[0]),'Not a sequential append')
    raw=[r[1:] for r in lines if r.startswith('+') and not r.startswith('+++ ')]
    require(len(raw)==1,'Not one appended payout');r=json.loads(raw[0]);require(raw[0]==compact(r) and set(r)=={'id','inputs','expected'} and r['id']==f'{code}-{n:04}','Noncanonical or incorrect case identity')
    i,e=r['inputs'],r['expected'];require(set(i)=={'chapter','amount','state','policy','faces','stock','cap'} and i['chapter']==code,'Wrong quote inputs')
    faces,stock,amount,cap=i['faces'],i['stock'],i['amount'],i['cap'];nat=lambda x:type(x) is int and x>=0
    require(type(amount) is int and amount>0 and (cap is None or nat(cap)) and 1<=len(faces)==len(stock)<=4 and all(type(f) is int and f>0 for f in faces) and faces==sorted(set(faces),reverse=True) and all(nat(x) and x<=12 for x in stock),'Invalid inventory')
    require(set(e)=={'outcome','exact_plans','eligible_plans','minimum_notes','use','left'},'Missing quote evidence')
    exact,eligible,least=e['exact_plans'],e['eligible_plans'],e['minimum_notes'];require(nat(exact) and nat(eligible) and eligible<=exact and ((least is None and exact==0) or (nat(least) and least>0 and exact>0)), 'Inconsistent plan counts')
    left,chosen=e['left'],e['use'];status='ready' if eligible else 'note-limit' if exact else 'short-stock' if sum(f*v for f,v in zip(faces,stock))<amount else 'no-exact-mix'
    require(e['outcome']==status and len(left)==len(faces) and all(nat(x) for x in left),'Wrong outcome or remaining stock')
    if chosen is None:
        require(not eligible and left==stock,'An invalid refusal consumed notes')
    else:
        require(eligible and len(chosen)==len(stock) and all(nat(x) for x in chosen) and sum(f*v for f,v in zip(faces,chosen))==amount and (cap is None or sum(chosen)<=cap) and left==[s-u for s,u in zip(stock,chosen)],'Chosen vector does not reconcile')
    # Labels alone must never make a second identical numeric query count as new.
    return raw[0]+'\n',compact([faces,stock,amount,i['policy'],cap])


def audit(repo,start,end,**options):
    return audit_series(repo,start,end,shelf=SHELF,contract=contract,added=added,
                        sizes={f'P{i:02}':936 for i in range(1,33)},span=72,**options)


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('start');p.add_argument('head')
    p.add_argument('--repo',type=Path,default=ROOT);p.add_argument('--day');p.add_argument('--offset')
    p.add_argument('--expect-originals',type=int);p.add_argument('--complete',action='store_true');a=p.parse_args()
    try:print(json.dumps(audit(a.repo,a.start,a.head,day=a.day,offset=a.offset,expected=a.expect_originals,complete=a.complete),indent=2))
    except (ValueError,TypeError,KeyError,OSError,subprocess.CalledProcessError) as exc:
        print('History not verified: '+str(exc),file=sys.stderr);return 1
    return 0


if __name__=='__main__':
    sys.exit(main())
