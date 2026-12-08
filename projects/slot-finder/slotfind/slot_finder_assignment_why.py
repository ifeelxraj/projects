"""Explain one named edge, separately from whether the canonical optimum uses it."""

from .slot_finder_venue import POLICIES, allocation


def why(ctx,args):
    by_session={v.name:i for i,v in enumerate(ctx.venue.sessions)};by_room={v.name:i for i,v in enumerate(ctx.venue.rooms)}
    if args.session not in by_session or args.room not in by_room:raise ValueError('use session and room names from show')
    i=by_session[args.session];j=by_room[args.room];s=ctx.venue.sessions[i];r=ctx.venue.rooms[j]
    policy=ctx.case['inputs']['policy'];ignore,before,after=POLICIES[policy];conflicts=[]
    for raw,status in r.bookings:
        if status!='busy' and not (status=='tentative' and not ignore):continue
        actual=raw.padded(before,after)
        if actual.intersect(ctx.when):conflicts.append({'booking':str(raw),'status':status,'blocks':str(actual)})
    outside=not any(w.contains(ctx.when) for w in ctx.venue.windows);missing=sorted(set(s.needs)-set(r.amenities));seats=max(0,s.people-r.seats)
    eligible=not (outside or missing or seats or conflicts);edges,plan=allocation(ctx.venue,ctx.when,policy)
    if eligible!=(j in edges[i]):raise ValueError('explanation disagrees with allocation')
    return {'id':ctx.case['id'],'session':s.name,'room':r.name,'eligible':eligible,'selected':plan.assigned[i]==j,
            'outside_windows':outside,'additional_seats_needed':seats,'missing_amenities':missing,'conflicts':conflicts}
