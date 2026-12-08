"""Read one bounded local JSON brief. No calendar account, remote requests or reservations."""

import csv
import json
from pathlib import Path
from stat import S_ISREG
from .slot_finder_venue import POLICIES, parse, report

LIMIT=262144


def unique_object(pairs):
    result={}
    for k,v in pairs:
        if k in result:raise ValueError('duplicate JSON key: '+k)
        result[k]=v
    return result


def read_doc(path,stdin=None):
    if path=='-':
        if stdin is None:raise ValueError('no stdin for this operation')
        raw=stdin.read(LIMIT+1)
    else:
        p=Path(path)
        if not S_ISREG(p.stat().st_mode):raise ValueError('choose a regular JSON file')
        with p.open('rb') as f:raw=f.read(LIMIT+1)
    data=raw.encode('utf-8') if isinstance(raw,str) else raw
    if len(data)>LIMIT:raise ValueError('JSON exceeds 256 KiB')
    try:return json.loads(data.decode('utf-8-sig'),object_pairs_hook=unique_object)
    except RecursionError as exc:raise ValueError('JSON is too deeply nested') from exc


def options(sub,interval_arg):
    p=sub.add_parser('allocate',help='match simultaneous sessions to distinct compatible rooms')
    p.add_argument('request',type=interval_arg,metavar='START-END');p.add_argument('--brief',required=True,metavar='FILE')
    p.add_argument('--policy',choices=tuple(POLICIES),default='strict')
    p.add_argument('--format',choices=('json','csv'),default='json')
    p.add_argument('--require-all',action='store_true',help='exit 3 when not all sessions can be seated')


def run(args,stdin,stdout,stderr):
    try:
        venue=parse(read_doc(args.brief,stdin));result=report(venue,args.request,args.policy)
        if args.format=='csv':
            writer=csv.writer(stdout);writer.writerow(['session','status','room','eligible_json'])
            for row in result['assignments']:
                writer.writerow([row['session'],'placed' if row['room'] is not None else 'unplaced',row['room'],
                                 json.dumps(row['eligible'],ensure_ascii=False,separators=(',',':'))])
        else:
            print(json.dumps(result,ensure_ascii=False,indent=2),file=stdout)
        return 3 if args.require_all and not result['complete'] else 0
    except (ValueError,TypeError,KeyError) as exc:
        print('Invalid venue brief: '+str(exc),file=stderr);return 1
    except OSError as exc:
        print('Brief I/O error: '+str(exc),file=stderr);return 2
