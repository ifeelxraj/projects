"""Illustrate first-fit's failure with a concrete alternating improvement path when one exists."""

from collections import deque
from .slot_finder_venue import allocation


def first_fit(edges):
    used=set();chosen=[]
    for e in edges:
        r=next((j for j in e if j not in used),None);chosen.append(r)
        if r is not None:used.add(r)
    return chosen


def improvement(edges,chosen):
    owner={r:i for i,r in enumerate(chosen) if r is not None}
    # Breadth-first alternating search; reconstruct a shortest path, including its free endpoint.
    previous={i:None for i,r in enumerate(chosen) if r is None};pending=deque(previous);seen=set()
    while pending:
        i=pending.popleft()
        for r in edges[i]:
            if r in seen:continue
            seen.add(r)
            if r not in owner:
                path=[(i,r)]
                while previous[i] is not None:
                    i,earlier=previous[i];path.append((i,earlier))
                return list(reversed(path))
            if owner[r] not in previous:
                previous[owner[r]]=(i,r);pending.append(owner[r])
    return []


def greedy(ctx,args):
    edges,opt=allocation(ctx.venue,ctx.when,ctx.case['inputs']['policy']);chosen=first_fit(edges);path=improvement(edges,chosen);k=sum(r is not None for r in chosen)
    if bool(path)!=(k<opt.count):raise ValueError('augmenting path did not explain gap')
    fixed=chosen[:]
    for i,r in path:fixed[i]=r
    used=[r for r in fixed if r is not None]
    if len(set(used))!=len(used) or len(used)!=k+int(bool(path)):raise ValueError('improvement failed')
    def names(plan):return [{'session':s.name,'room':None if r is None else ctx.venue.rooms[r].name} for s,r in zip(ctx.venue.sessions,plan)]
    return {'id':ctx.case['id'],'greedy_count':k,'maximum_count':opt.count,'greedy':names(chosen),
            'augmenting_path':[{'session':ctx.venue.sessions[i].name,'take':ctx.venue.rooms[r].name} for i,r in path],
            'after_one_improvement':names(fixed)}
