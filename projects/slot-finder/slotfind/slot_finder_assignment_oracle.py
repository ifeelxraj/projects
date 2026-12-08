"""Independent small-scene reference: minute coverage, enumerate assignments, enumerate Hall subsets."""

from functools import lru_cache
from itertools import combinations


def endpoints(text):
    def read(s):
        hour,minute=s.split(':');return int(hour)*60+int(minute)
    a,b=text.split('-');return read(a),read(b)


def matrix(brief,start,end,policy):
    windows=[endpoints(w) for w in brief['windows']]
    opened=all(any(lo<=t<hi for lo,hi in windows) for t in range(start,end))
    rooms=sorted(brief['rooms'],key=lambda r:r['name']);sessions=sorted(brief['sessions'],key=lambda s:s['name']);free=[]
    for room in rooms:
        occupied=False
        for b in room['bookings']:
            if b['status'] not in ('busy','tentative') or (policy=='confirmed' and b['status']=='tentative'):continue
            lo,hi=endpoints(b['when'])
            if policy=='setup':lo-=5
            if policy=='reset':hi+=8
            occupied |= lo<end and start<hi
        free.append(opened and not occupied)
    return tuple(tuple(j for j,r in enumerate(rooms) if free[j] and r['seats']>=s['people'] and set(s['needs'])<=set(r['amenities'])) for s in sessions)


@lru_cache(maxsize=8192)
def enumerate_optimum(edges,rooms):
    if rooms>7 or len(edges)>7:raise ValueError('the exhaustive teaching oracle supports at most seven of each')
    best=None;maximum=-1
    def visit(chosen,used):
        nonlocal best,maximum
        i=len(chosen)
        if i==len(edges):
            score=len(used)
            if score>maximum or (score==maximum and chosen<best):best=chosen;maximum=score
            return
        for r in edges[i]:
            if r not in used:visit(chosen+(r,),used|{r})
        visit(chosen+(rooms,),used)
    visit((),set());deficit=len(edges)-maximum;witness=set()
    if deficit:
        tight=[]
        for n in range(1,len(edges)+1):
            for subset in combinations(range(len(edges)),n):
                neighbors={r for i in subset for r in edges[i]}
                if len(subset)-len(neighbors)==deficit:tight.append(set(subset))
        if not tight:raise ValueError('no maximum-deficit subset')
        witness=set.intersection(*tight)
    neighbors=sorted({r for i in witness for r in edges[i]})
    if len(witness)-len(neighbors)!=deficit:raise ValueError('invalid minimum shortage witness')
    return tuple(None if v==rooms else v for v in best),maximum,tuple(sorted(witness)),tuple(neighbors)


def reference(brief,start,end,policy):
    edges=matrix(brief,start,end,policy);choices,k,w,n=enumerate_optimum(edges,len(brief['rooms']))
    return {'eligible':[list(e) for e in edges],'chosen':list(choices),'seated':k,'short_sessions':list(w),'short_rooms':list(n)}
