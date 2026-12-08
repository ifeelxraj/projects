"""Close one room for the requested sitting. Rerun the allocation instead of deleting its row."""

from copy import deepcopy
from .slot_finder_assignment_oracle import reference
from .slot_finder_venue import allocation,evidence,parse,report


def outage(ctx,args):
    if args.room not in {r.name for r in ctx.venue.rooms}:raise ValueError('unknown room in this sitting')
    changed=deepcopy(ctx.brief);room=next(r for r in changed['rooms'] if r['name']==args.room)
    room['bookings'].append({'when':str(ctx.when),'status':'busy'})
    v=parse(changed);p=ctx.case['inputs']['policy'];actual=evidence(*allocation(v,ctx.when,p))
    if actual!=reference(changed,ctx.when.start,ctx.when.end,p):raise ValueError('closure failed independent replay')
    before,after=report(ctx.venue,ctx.when,p),report(v,ctx.when,p);changes=[]
    for a,b in zip(before['assignments'],after['assignments']):
        if a['room']!=b['room']:changes.append({'session':a['session'],'was':a['room'],'now':b['room']})
    lost=before['seated']-after['seated']
    if lost not in (0,1):raise ValueError('closing one room cannot cost more than one placement')
    return {'id':ctx.case['id'],'closed':args.room,'lost_places':lost,'changed_assignments':changes,'alternative':after}
