"""List, check or replay the published sittings of the simultaneous room-assignment workbook."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from .slot_finder_assignment_cases import COUNT,SPAN,SHELF,SITTINGS,Workbook,chapters,compact
from .slot_finder_assignment_receipt import verify
from .slot_finder_allocate_command import read_doc
from .slot_finder_assignment_relations import relations
from .slot_finder_venue import report
from .slot_finder_assignment_views import Context, VIEWS, configure


def shard(j):
    return f'slot_finder_assignment_{j:03}.jsonl'


def worked(ch):
    return f'{ch.code}-{(81,375,668)[ch.wave]:04}'


def published(root):
    all_ch=chapters(root);out={}
    for p in sorted(root.iterdir()):
        if not p.is_dir():continue
        code=p.name.split('-',1)[0].upper();ch=all_ch.get(code)
        if not ch or p.name!=code.lower()+'-'+ch.slug:raise ValueError('unexpected sitting directory: '+p.name)
        out[code]=(p,ch)
    return out


def check(folder,ch):
    h=sha256();rows=[];names=[]
    for n,r in enumerate(Workbook(ch).records(),1):
        rows.append(compact(r)+'\n')
        if n%SPAN==0:
            name=shard(n//SPAN);raw=''.join(rows).encode();rows=[]
            if (folder/name).read_bytes()!=raw:raise ValueError('stored assignment differs: '+str(folder/name))
            names.append(name);h.update(name.encode()+b'\0'+raw)
    if rows or len(names)*SPAN!=COUNT or sorted(p.name for p in folder.glob('*.jsonl'))!=names:raise ValueError('unexpected shards')
    return {'chapter':ch.code,'cases':COUNT,'shards':len(names),'sha256':h.hexdigest()}


def replay(books,ident):
    m=re.fullmatch(r'(A[0-9]{2})-([0-9]{4})',ident)
    if not m or m[1] not in books:raise ValueError('unknown published case ID; see list')
    folder,ch=books[m[1]];book=Workbook(ch);n=int(m[2]);r=book.record(n)
    line=(folder/shard((n-1)//SPAN+1)).read_text(encoding='utf-8').splitlines()[(n-1)%SPAN]
    if line!=compact(r):raise ValueError('case did not reproduce: '+ident)
    _,_,b,v,w=book.query(n)
    return r,ch,b,v,w


def main(argv=None,*,root=SHELF,out=None):
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(required=True,dest='cmd')
    sub.add_parser('relations',help='compare durations, rosters and booking rules').add_argument('chapter',nargs='?')
    sub.add_parser('list');check_p=sub.add_parser('check');check_p.add_argument('chapter',nargs='?');check_p.add_argument('--complete',action='store_true')
    sub.add_parser('verify',help='reproduce a local receipt').add_argument('file')
    sub.add_parser('show').add_argument('id');configure(sub);a=p.parse_args(argv)
    try:
        books=published(root)
        if a.cmd=='list': result=[{'chapter':k,'title':ch.card['title'],'sitting':SITTINGS[ch.wave],'worked':worked(ch),'cases':COUNT} for k,(_,ch) in books.items()]
        elif a.cmd in VIEWS:
            result=VIEWS[a.cmd][0](Context(*replay(books,a.id)),a)
            if isinstance(result,str):
                (out or sys.stdout).write(result);return 0
        elif a.cmd=='verify': result=verify(read_doc(a.file),lambda ident:Context(*replay(books,ident)))
        elif a.cmd=='relations':result=[relations(*books[k]) for k in ([a.chapter] if a.chapter else books)]
        elif a.cmd=='check':
            if a.complete and (a.chapter or set(books)!=set(chapters(root))):raise ValueError('complete check requires every sitting')
            result=[check(*books[k]) for k in ([a.chapter] if a.chapter else books)]
        else:
            r,ch,brief,v,w=replay(books,a.id);result={**r,'question':ch.card['question'],'allocation':report(v,w,r['inputs']['policy'])}
        print(json.dumps(result,ensure_ascii=False,indent=2),file=out or sys.stdout);return 0
    except (ValueError,TypeError,KeyError,IndexError,OSError) as exc:
        print('Allocation workbook not verified: '+str(exc),file=sys.stderr);return 1


if __name__=='__main__':
    sys.exit(main())
