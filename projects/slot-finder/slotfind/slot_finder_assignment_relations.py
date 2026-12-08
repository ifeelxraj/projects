"""Compare related, stored queries. A later finish or stricter booking rule cannot open a room."""

from collections import Counter
import json
from .slot_finder_assignment_cases import DEMAND,LENGTHS,STARTS,Workbook
from .slot_finder_venue import POLICIES


def restrict(loose,tight):
    a,b=loose['eligible'],tight['eligible']
    if len(a)!=len(b) or any(not set(y)<=set(x) for x,y in zip(a,b)) or tight['seated']>loose['seated']:
        raise ValueError('constraining the same sessions cannot add edges or increase the maximum')
    return loose['seated']-tight['seated']


def relations(folder,ch):
    # The workbook check is an independent solver check; this one tests implications across records.
    cases={};stats=Counter();book=Workbook(ch)
    for f in sorted(folder.glob('*.jsonl')):
        for line in f.read_text(encoding='utf-8').splitlines():
            c=json.loads(line);i=c['inputs'];key=(i['start'],i['duration'],i['demand'],i['policy'])
            if i['chapter']!=ch.code or key in cases:raise ValueError('unexpected or repeated query in '+ch.code)
            cases[key]=c['expected']
    if len(cases)!=980:raise ValueError('incomplete sitting: '+ch.code)
    for delta in STARTS:
        t=ch.card['opening']+120*ch.wave+delta
        for j,length in enumerate(LENGTHS):
            for roster in DEMAND:
                def case(policy):return cases[t,length,roster,policy]
                for loose,tight in [('confirmed','strict'),('strict','setup'),('strict','reset')]:
                    gap=restrict(case(loose),case(tight));stats['policy_pairs']+=1;stats['lower_maxima']+=bool(gap)
                if j:
                    for policy in POLICIES:
                        gap=restrict(cases[t,LENGTHS[j-1],roster,policy],case(policy));stats['duration_pairs']+=1;stats['lower_maxima']+=bool(gap)
            for policy in POLICIES:
                listed=cases[t,length,'listed',policy]
                for mode in ('larger','equipped'):
                    gap=restrict(listed,cases[t,length,mode,policy]);stats['requirement_pairs']+=1;stats['lower_maxima']+=bool(gap)
                for mode,change in [('standby',1),('one-away',-1)]:
                    other=cases[t,length,mode,policy];difference=(other['seated']-listed['seated'])*change
                    def named(demand,rows):
                        names=[s.name for s in book.scenes[demand][1].sessions]
                        if len(names)!=len(rows['eligible']):raise ValueError('roster size mismatch')
                        return dict(zip(names,rows['eligible']))
                    base,alt=named('listed',listed),named(mode,other);small,big=(base,alt) if change==1 else (alt,base)
                    if difference not in (0,1) or len(big)!=len(small)+1 or any(big.get(k)!=v for k,v in small.items()):
                        raise ValueError('adding/removing one session changed other edges or too many places')
                    stats['roster_pairs']+=1
    return {'chapter':ch.code,**stats}
