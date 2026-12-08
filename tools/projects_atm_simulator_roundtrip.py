#!/usr/bin/env python3
"""Exercise the published ATM payout CLI and off-process launcher against independently verified cases."""

import argparse
from io import StringIO
import json
from pathlib import Path
import subprocess
import sys

DESK=Path(__file__).resolve().parents[1]/'projects/atm-simulator'
sys.path.insert(0,str(DESK))
from payout.atm_simulator_payout_command import main as quote_cli
from payout.atm_simulator_payout_lab import catalog, replay, SHELF
from payout.atm_simulator_payout_receipt import arguments


def sample_ids(code):
    offset=int(code[1:])-1
    for state in range(9):
        for target in range(13):
            policy=(offset+state+target)%4; capped=(offset+target+state//2)%2
            yield f'{code}-{1+104*state+8*target+2*policy+capped:04}'


def check(case,status,text):
    expected=case['expected'];i=case['inputs']
    want={'amount_cents':i['amount'],'faces':i['faces'],'stock':i['stock'],'policy':i['policy'],'max_notes':i['cap'],'quote':expected}
    if status!=(0 if expected['outcome']=='ready' else 3) or json.loads(text)!=want:
        raise ValueError('public command disagrees with stored decision: '+case['id'])


def audit(books,code):
    _,spec=books[code];calls=0;declined=0
    for ident in sample_ids(code):
        case,_=replay(books,ident);out,err=StringIO(),StringIO();status=quote_cli(arguments(case),out=out,err=err)
        if err.getvalue():raise ValueError(ident+': '+err.getvalue())
        check(case,status,out.getvalue());calls+=1;declined+=int(status==3)
    ident=f"{code}-{spec['worked']:04}";case,_=replay(books,ident)
    run=subprocess.run([sys.executable,str(DESK/'atm-simulator-payout'),*arguments(case)],capture_output=True,text=True)
    if run.stderr:raise ValueError(ident+': '+run.stderr)
    check(case,run.returncode,run.stdout)
    return {'chapter':code,'cli_replays':calls,'valid_refusals':declined,'launcher_case':ident}


def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--chapter');a=p.parse_args(argv)
    try:
        books=catalog(SHELF);codes=[a.chapter] if a.chapter else sorted(books)
        if not codes or any(k not in books for k in codes):raise ValueError('choose a published drawer')
        print(json.dumps([audit(books,k) for k in codes],indent=2))
    except (ValueError,OSError,KeyError,subprocess.SubprocessError) as exc:
        print('Payout replay not verified: '+str(exc),file=sys.stderr);return 1
    return 0


if __name__=='__main__':
    sys.exit(main())
