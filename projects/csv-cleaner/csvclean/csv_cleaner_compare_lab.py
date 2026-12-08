"""Read-only CSV reconciliation workbook. Check all delivered chapters or replay one case."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import sys

from .csv_cleaner_compare_exports import export_files, export_pair
from .csv_cleaner_compare_sheet import sheet
from .csv_cleaner_compare_receipt import receipt, load_receipt, verify
from .csv_cleaner_compare_packet import packet, publish_packet
from .csv_cleaner_compare_trace import key_trace
from .csv_cleaner_reconcile_cases import COUNT, SPAN, Pair, compact, coordinate, records, validate

SHELF = Path(__file__).resolve().parents[1]/'examples'/'reconcile'
SPEC = 'csv-cleaner-export-pair.json'


def shard(n):
    return f'csv_cleaner_comparison_{n:03}.jsonl'


def catalog(root):
    chapters = {}
    for f in sorted(root.glob('*/'+SPEC)):
        s=json.loads(f.read_text(encoding='utf-8')); validate(s)
        if s['code'] in chapters or f.parent.name != s['code'].lower()+'-'+s['slug']:
            raise ValueError('unexpected or repeated case chapter: '+str(f))
        chapters[s['code']] = (f.parent,s)
    return chapters


def check(folder,spec):
    h=hashlib.sha256(); names=[]; lines=[]
    for n,c in enumerate(records(spec),1):
        lines.append(compact(c)+'\n')
        if n%SPAN == 0:
            name=shard(n//SPAN); content=''.join(lines).encode()
            if (folder/name).read_bytes()!=content:raise ValueError('case evidence differs: '+str(folder/name))
            h.update(name.encode()+b'\0'+content); names.append(name);lines=[]
    if lines or len(names)*SPAN!=COUNT or sorted(p.name for p in folder.glob('*.jsonl'))!=names:
        raise ValueError('missing or unexpected comparison shards: '+str(folder))
    return {'chapter':spec['code'],'cases':COUNT,'shards':len(names),'sha256':h.hexdigest()}


def replay(books,ident):
    m=re.fullmatch(r'(C[0-9]{2})-([0-9]{4})',ident)
    if not m or m[1] not in books: raise ValueError('unknown case ID; use list')
    folder,s=books[m[1]];n=int(m[2]);i=coordinate(s,n)
    c=json.loads((folder/shard((n-1)//SPAN+1)).read_text(encoding='utf-8').splitlines()[(n-1)%SPAN])
    pair=Pair(s,i['edit'],i['delivery']);r,e=pair.run(i['view'],i['policy'])
    if c!={'id':ident,'inputs':i,'expected':e}:raise ValueError('case failed identity or result check: '+ident)
    return c,pair,r


def main(argv=None,*,root=SHELF,out=None):
    out=sys.stdout if out is None else out
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(required=True,dest='cmd')
    sub.add_parser('list');sub.add_parser('check').add_argument('chapter',nargs='?')
    sub.add_parser('show').add_argument('id')
    sub.add_parser('sheet',help='print an offline HTML evidence sheet').add_argument('id')
    export=sub.add_parser('export',help='write the two exact fictional snapshots into a new directory')
    export.add_argument('id');export.add_argument('directory',type=Path)
    sub.add_parser('receipt',help='emit an offline case receipt').add_argument('id')
    sub.add_parser('verify',help='reproduce a saved case receipt locally').add_argument('file',type=Path)
    pack=sub.add_parser('packet',help='save the fictional sources, receipt and offline sheet as a new ZIP')
    pack.add_argument('id');pack.add_argument('file',type=Path)
    trace=sub.add_parser('key',help='trace one normalized key back to fictional source records')
    trace.add_argument('id');trace.add_argument('components',nargs='+')
    a=p.parse_args(argv)
    try:
        books=catalog(root)
        if a.cmd=='list': result=[dict(code=k,title=s['title'],cases=COUNT) for k,(_,s) in books.items()]
        elif a.cmd=='verify': result=verify(load_receipt(a.file),books,replay)
        elif a.cmd=='check': result=[check(*books[k]) for k in ([a.chapter] if a.chapter else books)]
        else:
            c,pair,r=replay(books,a.id)
            if a.cmd=='sheet':
                out.write(sheet(c,pair,r));return 0
            if a.cmd=='export':
                export_pair(a.directory,export_files(c,pair,r));result={'id':a.id,'directory':str(a.directory)}
            elif a.cmd=='packet':
                content=packet(c,pair,r);publish_packet(a.file,content);result={'id':c['id'],'bytes':len(content)}
            elif a.cmd=='receipt': result=receipt(c,pair,r)
            elif a.cmd=='key': result=key_trace(c,pair,r,a.components)
            else: result={**c,'title':pair.spec['title'],'question':pair.spec['question'],'comparison':r.report(len(r.groups))}
        print(json.dumps(result,indent=2,ensure_ascii=False),file=out)
    except (ValueError,TypeError,KeyError,IndexError,OSError) as exc:
        print('Workbook not verified: '+str(exc),file=sys.stderr);return 1
    return 0


if __name__=='__main__':
    raise SystemExit(main())
