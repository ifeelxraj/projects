#!/usr/bin/env python3
"""Exercise the real allocation command on rotating workbook samples. No external calendar or network."""

import argparse
import csv
from io import StringIO
import json
from pathlib import Path
import subprocess
import sys

DESK=Path(__file__).resolve().parents[1]/'projects/slot-finder';sys.path.insert(0,str(DESK))
from slotfind.slot_finder_assignment_cases import SHELF
from slotfind.slot_finder_assignment_lab import published,replay,worked
from slotfind.slot_finder_commands import main as allocate


def samples(code):
    # One roster per (start, duration, policy); rotate rosters between neighboring cases and sittings.
    shift=int(code[1:])-1
    for t in range(7):
        for length in range(7):
            for policy in range(4):yield f'{code}-{1+140*t+20*length+4*((shift+t+length+policy)%5)+policy:04}'


def expected(c,v,when):
    e=c['expected'];rooms=[r.name for r in v.rooms];groups=[s.name for s in v.sessions];k=e['seated']
    if not len(groups)==len(e['eligible'])==len(e['chosen']):raise ValueError('roster size mismatch')
    return {'interval':str(when),'policy':c['inputs']['policy'],'seated':k,'requested':len(groups),'complete':k==len(groups),
            'assignments':[{'session':name,'eligible':[rooms[j] for j in row],'room':None if r is None else rooms[r]} for name,row,r in zip(groups,e['eligible'],e['chosen'])],
            'shortage':None if k==len(groups) else {'sessions':[groups[j] for j in e['short_sessions']],'rooms':[rooms[j] for j in e['short_rooms']],'missing':len(groups)-k}}


def check(want,rc,output,fmt):
    if rc!=(0 if want['complete'] else 3):raise ValueError('public status differs from stored result')
    if fmt=='json':good=json.loads(output)==want
    else:
        rows=list(csv.DictReader(StringIO(output,newline='')));good=len(rows)==len(want['assignments'])
        for row,a in zip(rows,want['assignments']):
            r=a['room'];good &= set(row)=={'session','status','room','eligible_json'} and row['session']==a['session'] and row['status']==('unplaced' if r is None else 'placed') and row['room']==(r or '') and json.loads(row['eligible_json'])==a['eligible']
    if not good:raise ValueError('public '+fmt+' differs from stored assignment')


def audit(books,code):
    counts={'json':0,'csv':0};refused=0
    for n,ident in enumerate(samples(code)):
        c,ch,b,v,w=replay(books,ident);fmt=('json','csv')[(n//4+n)%2];out,err=StringIO(newline=''),StringIO();args=['allocate',str(w),'--brief','-','--policy',c['inputs']['policy'],'--require-all','--format',fmt]
        rc=allocate(args,stdin=StringIO(json.dumps(b)),stdout=out,stderr=err);check(expected(c,v,w),rc,out.getvalue(),fmt)
        if err.getvalue():raise ValueError(ident+': '+err.getvalue())
        counts[fmt]+=1;refused+=rc==3
    ident=worked(ch);c,_,b,v,w=replay(books,ident);run=subprocess.run([sys.executable,str(DESK/'slot-finder'),'allocate',str(w),'--brief','-','--policy',c['inputs']['policy'],'--require-all'],input=json.dumps(b),capture_output=True,text=True)
    if run.stderr:raise ValueError(run.stderr)
    check(expected(c,v,w),run.returncode,run.stdout,'json')
    return {'chapter':code,'samples':sum(counts.values()),'formats':counts,'valid_shortages':refused,'launcher':ident}


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--chapter');a=p.parse_args()
    try:
        books=published(SHELF);codes=[a.chapter] if a.chapter else sorted(books)
        if not codes or any(k not in books for k in codes):raise ValueError('choose a published sitting')
        print(json.dumps([audit(books,k) for k in codes],indent=2))
    except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError) as exc:
        print('Public allocation not reproduced: '+str(exc),file=sys.stderr);return 1
    return 0


if __name__=='__main__':sys.exit(main())
