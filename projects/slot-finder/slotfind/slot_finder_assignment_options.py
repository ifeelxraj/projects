"""All choices that can appear in an optimum, not just one lexical representative."""

from .slot_finder_assignment import maximum
from .slot_finder_venue import allocation


def possibilities(edges,rooms,seated):
    free=set(range(rooms));result=[]
    for i,row in enumerate(edges):
        rest=edges[:i]+edges[i+1:]
        options=[r for r in row if 1+maximum(rest,0,free-{r})==seated]
        result.append((options,maximum(rest,0,free)==seated))
    return result


def options(ctx,args):
    e,m=allocation(ctx.venue,ctx.when,ctx.case['inputs']['policy']);names=[r.name for r in ctx.venue.rooms]
    return {'id':ctx.case['id'],'seated':m.count,'choices':[{'session':s.name,'rooms_in_optima':[names[r] for r in rs],
            'can_miss_out':may,'same_room_in_every_optimum':bool(len(rs)==1 and not may)} for s,(rs,may) in zip(ctx.venue.sessions,possibilities(e,len(names),m.count))]}
