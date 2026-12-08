"""Generate fictional quotes and check the split search against a whole-inventory enumeration."""

from functools import lru_cache
from itertools import product
import json
import re
from .atm_simulator_payout import Drawer, POLICIES, quote

STATES = ('opening','small-empty','large-empty','last-small','last-large','small-refill','large-refill','middle-short','singletons')
SPAN, COUNT = 72, 936


def compact(x):
    return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',', ':'),allow_nan=False)


def validate(spec):
    if set(spec) != {'code','slug','title','question','faces','stock','requests','cap','worked'}:
        raise ValueError('unexpected drawer template fields')
    if not re.fullmatch(r'P\d{2}',spec['code']) or not re.fullmatch('[a-z0-9]+(?:-[a-z0-9]+)*',spec['slug']):
        raise ValueError('invalid drawer chapter')
    d = Drawer(tuple(spec['faces']),tuple(spec['stock']))
    if len(d.faces) < 3 or any(n < 2 or n > 10 for n in d.counts):
        raise ValueError('use three or four cassettes with room for stock variations')
    targets=spec['requests']
    if len(targets)!=13 or len(set(targets))!=13 or any(type(n) is not int or not 1<=n<=48000001 for n in targets):
        raise ValueError('provide thirteen different positive requests in cents')
    if type(spec['cap']) is not int or not 1<=spec['cap']<10: raise ValueError('invalid classroom note cap')
    if type(spec['worked']) is not int or not 1<=spec['worked']<=COUNT: raise ValueError('invalid worked example')
    if not all(isinstance(spec[k],str) and spec[k].strip() for k in ('title','question')): raise ValueError('missing question')
    return d


def inventory(base, state):
    n = list(base)
    if state == 'small-empty': n[-1]=0
    elif state == 'large-empty': n[0]=0
    elif state == 'last-small': n[-1]=1
    elif state == 'last-large': n[0]=1
    elif state == 'small-refill': n[-1]+=2
    elif state == 'large-refill': n[0]+=2
    elif state == 'middle-short': n[1]-=1
    elif state == 'singletons': n=[1]*len(n)
    elif state != 'opening': raise ValueError('unknown drawer state')
    return tuple(n)


@lru_cache(maxsize=12)
def exhaustive(faces, stock):
    """Separate solver: visit every full vector once. No production split, rank or accumulation."""
    table = {}
    for vector in product(*(range(n+1) for n in stock)):
        total=sum(f*v for f,v in zip(faces,vector))
        table.setdefault(total,[]).append(vector)
    return table


def reference(i):
    stock=tuple(i['stock']);faces=tuple(i['faces']);amount=i['amount'];cap=i['cap'];policy=i['policy']
    plans=exhaustive(faces,stock).get(amount,[])
    allowed=[v for v in plans if cap is None or sum(v)<=cap]
    if allowed:
        finalists=allowed
        if policy in ('reserve-large','reserve-small'):
            j=0 if policy=='reserve-large' else -1
            reserved=min(v[j] for v in finalists); finalists=[v for v in finalists if v[j]==reserved]
        minimum=min(map(sum,finalists));shortest=[v for v in finalists if sum(v)==minimum]
        chosen=max(shortest,key=lambda v:v[::-1] if policy=='fewest-small' else v)
        outcome='ready'
    else:
        chosen=None
        outcome=('note-limit' if plans else 'short-stock' if amount>sum(f*n for f,n in zip(faces,stock)) else 'no-exact-mix')
    return dict(outcome=outcome,exact_plans=len(plans),eligible_plans=len(allowed),minimum_notes=min(map(sum,plans),default=None),
                use=None if chosen is None else list(chosen),left=[n-v for n,v in zip(stock,chosen)] if chosen is not None else list(stock))


def inputs(spec,n):
    if type(n) is not int or not 1<=n<=COUNT: raise ValueError('case outside drawer')
    index=n-1;state=STATES[index//104]
    return dict(chapter=spec['code'],state=state,amount=spec['requests'][index//8%13],policy=POLICIES[index//2%4],
                cap=spec['cap'] if index%2 else None,faces=spec['faces'],stock=list(inventory(spec['stock'],state)))


def record(spec,n):
    i=inputs(spec,n); actual=quote(Drawer(tuple(i['faces']),tuple(i['stock'])),i['amount'],policy=i['policy'],cap=i['cap'])
    if actual!=reference(i): raise ValueError(f"split search differs from exhaustive enumeration: {spec['code']}-{n:04}")
    return dict(id=f"{spec['code']}-{n:04}",inputs=i,expected=actual)


def records(spec):
    validate(spec)
    for n in range(1, COUNT+1): yield record(spec,n)
