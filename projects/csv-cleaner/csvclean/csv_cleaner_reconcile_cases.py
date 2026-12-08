"""Synthetic export pairs. Validate the parsed comparison against uncoded source rows."""

from bisect import bisect_left
import csv
import hashlib
from io import StringIO
from itertools import groupby
import json
import re
from unicodedata import normalize

from .csv_cleaner_reconcile import reconcile

EDITS = ('unchanged','omit','repeat','revise','rekey','move-line','pad-key','spell-key','pad-value',
         'spell-value','swap','restate','erase-note','unit','arrival')
DELIVERIES = ('snapshot','resend','archive','overlap')
VIEWS = {'headline': ((0,), (2,)), 'ledger': ((0,), (1,2,3,4)),
         'line': ((0,1), (2,3)), 'annotated': ((0,1), (2,3,4))}
POLICIES = {'literal': ('exact','exact'), 'trimmed': ('trim','trim'),
            'fold-keys': ('fold','exact'), 'fold-both': ('fold','fold')}
SPAN, COUNT = 64, 960


def compact(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False)


def digest(obj):
    return hashlib.sha256(compact(obj).encode()).hexdigest()


def validate(s):
    if set(s) != {'code','slug','title','question','columns','before','alternative','revision'}:
        raise ValueError('unexpected case-template fields')
    if not re.fullmatch(r'C[0-9]{2}',s['code']) or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',s['slug']):
        raise ValueError('invalid chapter identity')
    h, rows = s['columns'], s['before']
    if len(h) != 5 or not all(isinstance(x,str) and x.strip() for x in h) or len(set(h)) != 5:
        raise ValueError('five distinct named columns required')
    if not 4 <= len(rows) <= 30 or not all(len(r)==5 and all(isinstance(v,str) for v in r) and all(x.strip() for x in r[:2]) for r in rows):
        raise ValueError('use a small, rectangular fictional ledger with complete key components')
    if len(s['alternative']) != 2 or any(not isinstance(x,str) or not x.strip() for x in s['alternative']):
        raise ValueError('alternate key and value spellings required')
    if len(s['revision']) != 3 or any(not isinstance(x,str) or not x.strip() for x in s['revision']):
        raise ValueError('new ID, payload and unit required')
    if s['revision'][0] in {r[0] for r in rows} or s['revision'][1] == rows[0][2]:
        raise ValueError('a rekey or revision must really change the source')
    if rows[0][0] != rows[1][0] or rows[0][2] == rows[1][2] or rows[0][1] == rows[-1][1]:
        raise ValueError('the swap and line-move witnesses must be distinct')


def raw_pair(spec, edit, delivery):
    left = [r[:] for r in spec['before']]
    right = [r[:] for r in left]
    a,b = right[:2]
    new_id, revision, unit = spec['revision']
    if edit == 'omit': right.pop(0)
    elif edit == 'repeat': right.append(a[:])
    elif edit == 'revise': a[2] = revision
    elif edit == 'rekey': a[0] = new_id
    elif edit == 'move-line': a[1] = left[-1][1]
    elif edit == 'pad-key': a[0] = '\t'+a[0]+' '
    elif edit == 'spell-key': a[0] = spec['alternative'][0]
    elif edit == 'pad-value': a[2] = ' '+a[2]+'\u00a0'
    elif edit == 'spell-value': a[2] = spec['alternative'][1]
    elif edit == 'swap': a[2], b[2] = b[2], a[2]
    elif edit == 'restate': a[2], b[2] = revision, revision
    elif edit == 'erase-note': a[4] = ''
    elif edit == 'unit': a[3] = unit
    elif edit == 'arrival': right.append([new_id,b[1],revision,unit,b[4]])
    elif edit != 'unchanged': raise ValueError('unknown edit')
    if delivery == 'resend':
        right.append(left[0][:]); right.reverse()
    elif delivery == 'archive':
        left.append([new_id,left[-1][1],left[-1][2],unit,'prior export']); left.reverse()
    elif delivery == 'overlap':
        left.append(left[1][:]); right.extend([right[-1][:],left[1][:]]); right = right[2:]+right[:2]
    elif delivery != 'snapshot': raise ValueError('unknown delivery')
    return left, right


FORMATS = {
    'snapshot': ((',', (0,1,2,3,4)), (',', (0,1,2,3,4))),
    'resend': ((',', (0,1,2,3,4)), (';', (4,2,0,3,1))),
    'archive': (('|', (3,0,1,4,2)), ('\t',(4,3,2,1,0))),
    'overlap': ((';', (2,1,4,3,0)), ('|', (1,4,3,0,2))),
}


def encode(header, rows, fmt):
    delimiter, order = fmt
    s = StringIO(newline='')
    w = csv.writer(s,delimiter=delimiter,lineterminator='\r\n')
    for row in [header]+rows:
        w.writerow([row[j] for j in order])
    return s.getvalue()


def oracle(left, right, key_indices, value_indices, modes):
    # Start on logical cells, *before* CSV serialization and header permutations.
    # Sort both lists and consume the earliest identical copy; no use of the engine's Counters.
    def cell(s, mode):
        if mode == 'exact': return s
        cleaned = s.strip()
        return cleaned if mode=='trim' else normalize('NFC',normalize('NFC',cleaned).casefold())
    def project(rows):
        flat = sorted((tuple(cell(r[j],modes[0]) for j in key_indices),
                       tuple(cell(r[j],modes[1]) for j in value_indices)) for r in rows)
        return {k:[v for _,v in group] for k,group in groupby(flat, key=lambda x:x[0])}
    def tally(seq):
        return [dict(values=list(v),copies=len(list(g))) for v,g in groupby(seq)]
    a, b = project(left), project(right)
    groups, matched = [], 0
    kinds = {k:0 for k in ('equal','new-key','gone-key','extra-before','extra-after','one-for-one','unpaired')}
    for k in sorted(set(a).union(b)):
        surplus, remaining = [], b.get(k,[])[:]
        for v in a.get(k,[]):
            pos = bisect_left(remaining,v)
            if pos < len(remaining) and remaining[pos] == v: remaining.pop(pos)
            else: surplus.append(v)
        kept = len(a.get(k,[]))-len(surplus)
        if k not in a: kind = 'new-key'
        elif k not in b: kind = 'gone-key'
        elif not surplus: kind = 'extra-after' if remaining else 'equal'
        elif not remaining: kind = 'extra-before'
        else: kind = 'one-for-one' if (len(surplus),len(remaining))==(1,1) else 'unpaired'
        groups.append(dict(key=list(k),kind=kind,matched=kept,before=tally(surplus),after=tally(remaining)))
        kinds[kind] += 1; matched += kept
    return groups, dict(before_rows=len(left),after_rows=len(right),matched_rows=matched,
                        before_only=len(left)-matched,after_only=len(right)-matched,kinds=kinds,
                        equal=matched==len(left)==len(right))


class Pair:
    def __init__(self, spec, edit, delivery):
        self.spec, self.delivery = spec, delivery
        self.left, self.right = raw_pair(spec,edit,delivery)
        self.formats = FORMATS[delivery]
        h = spec['columns']
        self.before, self.after = [encode(h,rows,fmt) for rows,fmt in zip((self.left,self.right),self.formats)]

    def run(self, view, policy):
        keys, vals = VIEWS[view]; modes = POLICIES[policy]; h = self.spec['columns']
        result = reconcile(StringIO(self.before,newline=''),StringIO(self.after,newline=''),keys=[h[j] for j in keys],
                           values=[h[j] for j in vals],key_mode=modes[0],value_mode=modes[1],
                           before_delimiter=self.formats[0][0],after_delimiter=self.formats[1][0])
        groups, summary = oracle(self.left,self.right,keys,vals,modes)
        if (result.groups,result.summary) != (groups,summary):
            raise ValueError('reparsed CSV disagrees with logical occurrence evidence')
        first = next((g for g in groups if g['kind']!='equal'),None)
        evidence = {'matched':summary['matched_rows'],'before_only':summary['before_only'],
                    'after_only':summary['after_only'],'different_keys':len(groups)-summary['kinds']['equal'],
                    'first':None if first is None else [first['key'],first['kind']], 'groups_sha256':digest(groups)}
        return result,evidence


def coordinate(spec, n):
    if not 1 <= n <= COUNT: raise ValueError('case outside chapter')
    k = n-1
    return dict(chapter=spec['code'],edit=EDITS[k//64],delivery=DELIVERIES[k//16%4],
                view=list(VIEWS)[k//4%4],policy=list(POLICIES)[k%4])


def records(spec):
    validate(spec)
    for n in range(1,COUNT+1):
        i = coordinate(spec,n)
        if (n-1)%16 == 0: pair = Pair(spec,i['edit'],i['delivery'])
        _,e = pair.run(i['view'],i['policy'])
        yield {'id':f"{spec['code']}-{n:04}",'inputs':i,'expected':e}
