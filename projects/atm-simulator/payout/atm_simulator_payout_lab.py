"""List, verify or replay the published cash-drawer workbook without a network connection."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from .atm_simulator_payout_near import neighbors
from .atm_simulator_payout_sheet import sheet
from .atm_simulator_payout_receipt import receipt, read_receipt, verify
from .atm_simulator_payout_kit import kit, publish
from .atm_simulator_payout_relations import review
from .atm_simulator_payout_compare import compare
from .atm_simulator_payout_cases import COUNT, SPAN, compact, record, records, validate

SHELF = Path(__file__).resolve().parents[1]/'examples'/'payout'
SPEC = 'atm-simulator-drawer.json'


def shard(j):
    return f'atm_simulator_payout_{j:03}.jsonl'


def catalog(root):
    books={}
    for p in sorted(root.glob('*/'+SPEC)):
        s=json.loads(p.read_text(encoding='utf-8'));validate(s)
        if s['code'] in books or p.parent.name!=s['code'].lower()+'-'+s['slug']:
            raise ValueError('unexpected or duplicate drawer: '+str(p))
        books[s['code']]=(p.parent,s)
    return books


def check(folder,spec):
    h=sha256();lines=[];names=[]
    for n,c in enumerate(records(spec),1):
        lines.append(compact(c)+'\n')
        if n%SPAN==0:
            name=shard(n//SPAN);raw=''.join(lines).encode();lines=[]
            if (folder/name).read_bytes()!=raw: raise ValueError('incorrect stored quote: '+str(folder/name))
            h.update(name.encode()+b'\0'+raw);names.append(name)
    if lines or len(names)*SPAN!=COUNT or sorted(p.name for p in folder.glob('*.jsonl'))!=names:
        raise ValueError('missing or extra drawer shards: '+str(folder))
    return {'chapter':spec['code'],'cases':COUNT,'shards':len(names),'sha256':h.hexdigest()}


def replay(books,ident):
    m=re.fullmatch(r'(P[0-9]{2})-([0-9]{4})',ident)
    if not m or m[1] not in books: raise ValueError('unknown case ID; see list')
    folder,spec=books[m[1]]; n=int(m[2]);r=record(spec,n)
    line=(folder/shard((n-1)//SPAN+1)).read_text(encoding='utf-8').splitlines()[(n-1)%SPAN]
    if line!=compact(r): raise ValueError('case did not reproduce: '+ident)
    return r,spec


def main(argv=None,*,root=SHELF,out=None):
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='cmd',required=True)
    sub.add_parser('list');sub.add_parser('check').add_argument('chapter',nargs='?');sub.add_parser('show').add_argument('id')
    sub.add_parser('compare',help='compare objective choices at fixed stock and note cap').add_argument('id')
    sub.add_parser('near',help='show the closest strictly lower and higher positive payable amounts').add_argument('id')
    sub.add_parser('sheet',help='write an offline evidence sheet as HTML').add_argument('id')
    sub.add_parser('receipt',help='emit a fictional case receipt').add_argument('id')
    sub.add_parser('verify',help='reproduce a saved case receipt').add_argument('file',type=Path)
    pack=sub.add_parser('kit',help='save a new ZIP of a fictional exercise and evidence')
    pack.add_argument('id');pack.add_argument('file',type=Path)
    sub.add_parser('relations',help='check stock and limit invariants across stored cases').add_argument('chapter',nargs='?')
    a=p.parse_args(argv)
    try:
        books=catalog(root)
        if a.cmd=='list': result=[dict(code=k,title=s['title'],worked=f"{k}-{s['worked']:04}",cases=COUNT) for k,(_,s) in books.items()]
        elif a.cmd=='compare': result=compare(replay(books,a.id)[0])
        elif a.cmd=='near': result=neighbors(replay(books,a.id)[0])
        elif a.cmd=='sheet':
            (out or sys.stdout).write(sheet(*replay(books,a.id)));return 0
        elif a.cmd=='receipt': result=receipt(replay(books,a.id)[0])
        elif a.cmd=='verify': result=verify(read_receipt(a.file),books,replay)
        elif a.cmd=='kit':
            content=kit(*replay(books,a.id));publish(a.file,content);result={'id':a.id,'bytes':len(content)}
        elif a.cmd=='relations': result=[review(*books[k]) for k in ([a.chapter] if a.chapter else books)]
        elif a.cmd=='check': result=[check(*books[k]) for k in ([a.chapter] if a.chapter else books)]
        else:
            r,s=replay(books,a.id); result={**r,'title':s['title'],'question':s['question']}
        print(json.dumps(result,indent=2,ensure_ascii=False),file=out or sys.stdout);return 0
    except (KeyError,TypeError,ValueError,OSError,IndexError) as exc:
        print('Workbook not verified: '+str(exc),file=sys.stderr);return 1


if __name__=='__main__':
    sys.exit(main())
