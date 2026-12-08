"""Fixed venue scenes and independently solved regression decisions. All data is fictional."""

from copy import deepcopy
from dataclasses import dataclass
from functools import lru_cache
from hashlib import sha256
import json
from pathlib import Path
import re
from .slot_finder_assignment_oracle import reference
from .slot_finder_time_ranges import Span
from .slot_finder_venue import POLICIES, allocation, evidence, parse

SHELF=Path(__file__).resolve().parents[1]/'examples/allocation'
CATALOG='slot-finder-venue-catalog.json'
SITTINGS=('opening','turnover','closing')
DEMAND=('listed','larger','equipped','standby','one-away')
STARTS=(0,6,12,18,30,42,54); LENGTHS=(5,10,15,20,30,45,60)
COUNT,SPAN=980,70


def compact(obj):
    return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)


def digest(obj):
    return sha256(compact(obj).encode()).hexdigest()


@dataclass
class Chapter:
    code:str
    slug:str
    wave:int
    card:dict


def chapters(root=SHELF):
    cards=json.loads((root/CATALOG).read_text(encoding='utf-8'));result={};seen=set()
    for j,c in enumerate(cards):
        if not re.fullmatch('[a-z0-9]+(?:-[a-z0-9]+)*',c['slug']) or c['slug'] in seen:raise ValueError('duplicate or invalid venue slug')
        seen.add(c['slug'])
        for w,sitting in enumerate(SITTINGS):
            code=f'A{3*j+w+1:02}';result[code]=Chapter(code,c['slug']+'-'+sitting,w,c)
    return result


def material(card,demand):
    b=deepcopy(card['brief']);groups=b['sessions']
    if demand=='larger':groups[0]['people']+=5
    elif demand=='equipped':
        if card['upgrade'] in groups[0]['needs']:raise ValueError('feature upgrade must change the first request')
        groups[0]['needs'].append(card['upgrade'])
    elif demand=='standby':groups.append(deepcopy(card['standby']))
    elif demand=='one-away':groups.pop()
    elif demand!='listed':raise ValueError('unknown demand variant')
    return b


def facts(v):
    # No IDs or room/session names in the signature. A new label is not a new physical problem.
    return [[str(w) for w in v.windows],sorted([[r.seats,list(r.amenities),[[str(s),status] for s,status in r.bookings]] for r in v.rooms]),
            sorted([[s.people,list(s.needs)] for s in v.sessions])]


class Workbook:
    def __init__(self,ch):
        self.chapter=ch;self.scenes={}
        for demand in DEMAND:
            brief=material(ch.card,demand);venue=parse(brief);self.scenes[demand]=(brief,venue,digest(facts(venue)))
        if len({v[2] for v in self.scenes.values()})!=len(DEMAND):raise ValueError('demand modes describe the same brief')

    def query(self,n):
        if type(n) is not int or not 1<=n<=COUNT:raise ValueError('case outside sitting')
        i=n-1;ch=self.chapter;start=ch.card['opening']+120*ch.wave+STARTS[i//140];length=LENGTHS[i//20%7]
        demand=DEMAND[i//4%5];policy=tuple(POLICIES)[i%4];brief,v,signature=self.scenes[demand]
        ident=f'{ch.code}-{n:04}';when=Span(start,start+length)
        data={'chapter':ch.code,'start':start,'duration':length,'demand':demand,'policy':policy,
              'problem_sha256':digest([signature,start,length,POLICIES[policy]])}
        return ident,data,brief,v,when

    def record(self,n):
        ident,i,b,v,w=self.query(n);out=evidence(*allocation(v,w,i['policy']))
        if out!=reference(b,w.start,w.end,i['policy']):raise ValueError('independent allocation disagrees: '+ident)
        return {'id':ident,'inputs':i,'expected':out}

    def records(self):
        for n in range(1,COUNT+1):yield self.record(n)
