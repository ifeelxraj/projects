"""Local venue briefs. Capacity, required amenities and the entire half-open time interval matter."""

from dataclasses import dataclass
from functools import lru_cache
from .slot_finder_assignment import solve
from .slot_finder_free_time import available_across, union
from .slot_finder_time_ranges import Span, span

POLICIES = {'strict': (False,0,0), 'confirmed': (True,0,0), 'setup': (False,5,0), 'reset': (False,0,8)}


def fields(obj, names):
    if not isinstance(obj,dict) or set(obj)!=set(names.split()): raise ValueError('expected fields: '+names)


def label(s):
    if not isinstance(s,str) or not 1<=len(s)<=80 or not s.isprintable() or s!=s.strip():
        raise ValueError('use a nonblank printable name, up to 80 characters, without outer spaces')
    return s


def sequence(value,lo,hi,what):
    if not isinstance(value,list) or not lo<=len(value)<=hi:raise ValueError(f'expected {lo} to {hi} {what}')
    return value


def tags(values):
    out=tuple(sorted(label(v) for v in sequence(values,0,16,'amenities')))
    if len(set(out))!=len(out):raise ValueError('duplicate amenity')
    return out


def positive(v):
    if type(v) is not int or not 1<=v<=10000:raise ValueError('seat counts must be whole numbers from 1 to 10000')
    return v


def interval(s):
    if not isinstance(s,str):raise ValueError('use START-END clock text for an interval')
    return span(s)


@dataclass(frozen=True)
class Room:
    name: str
    seats: int
    amenities: tuple
    bookings: tuple


@dataclass(frozen=True)
class Session:
    name: str
    people: int
    needs: tuple


@dataclass(frozen=True)
class Venue:
    windows: tuple
    rooms: tuple
    sessions: tuple


def named(items):
    ordered=tuple(sorted(items,key=lambda x:x.name))
    if len({x.name for x in ordered})!=len(ordered):raise ValueError('duplicate name within rooms or sessions')
    return ordered


def parse(brief):
    fields(brief,'windows rooms sessions')
    windows=tuple(union(interval(s) for s in sequence(brief['windows'],1,32,'work windows')))
    rooms=[];sessions=[]
    for r in sequence(brief['rooms'],0,32,'rooms'):
        fields(r,'name seats amenities bookings');blocks=[]
        for b in sequence(r['bookings'],0,64,'bookings per room'):
            fields(b,'when status');status=b['status']
            if status not in ('busy','tentative','free','cancelled'):raise ValueError('unknown booking status')
            blocks.append((interval(b['when']),status))
        rooms.append(Room(label(r['name']),positive(r['seats']),tags(r['amenities']),tuple(sorted(blocks))))
    for s in sequence(brief['sessions'],1,32,'sessions'):
        fields(s,'name people needs');sessions.append(Session(label(s['name']),positive(s['people']),tags(s['needs'])))
    return Venue(windows,named(rooms),named(sessions))


@lru_cache(maxsize=1024)
def gaps(windows,room,policy):
    ignore,before,after=POLICIES[policy]
    busy=[s.padded(before,after) for s,status in room.bookings if status=='busy' or (status=='tentative' and not ignore)]
    return tuple(available_across(windows,busy))


def allocation(venue,when,policy='strict'):
    if policy not in POLICIES:raise ValueError('unknown calendar policy')
    free=[r for r,room in enumerate(venue.rooms) if any(g.contains(when) for g in gaps(venue.windows,room,policy))]
    edges=tuple(tuple(r for r in free if venue.rooms[r].seats>=s.people and all(tag in venue.rooms[r].amenities for tag in s.needs)) for s in venue.sessions)
    return edges,solve(edges,len(venue.rooms))


def evidence(edges,m):
    return {'eligible':[list(r) for r in edges],'chosen':list(m.assigned),'seated':m.count,
            'short_sessions':list(m.short_sessions),'short_rooms':list(m.short_rooms)}


def report(venue,when,policy):
    edges,m=allocation(venue,when,policy);names=[r.name for r in venue.rooms];sessions=[s.name for s in venue.sessions]
    return {'interval':str(when),'policy':policy,'seated':m.count,'requested':len(edges),'complete':m.count==len(edges),
            'assignments':[{'session':name,'room':None if m.assigned[i] is None else names[m.assigned[i]],
                            'eligible':[names[r] for r in edges[i]]} for i,name in enumerate(sessions)],
            'shortage':None if m.count==len(edges) else {'sessions':[sessions[i] for i in m.short_sessions],
                     'rooms':[names[r] for r in m.short_rooms],'missing':len(edges)-m.count}}
