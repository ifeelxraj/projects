"""Strict neighbors under the same stock and note cap; never substitute an amount silently."""

from .atm_simulator_payout import Drawer, quote


def minimum_lengths(drawer):
    # With unprocessed faces identical, a shorter way to reach the same sum dominates a longer one.
    totals={0:0}
    for face,stock in zip(drawer.faces,drawer.counts):
        following={}
        for before,length in totals.items():
            for count in range(stock+1):
                value=before+count*face;notes=length+count
                if value not in following or notes<following[value]:following[value]=notes
        totals=following
    return totals


def neighbors(case):
    i=case['inputs'];drawer=Drawer(tuple(i['faces']),tuple(i['stock']));target=i['amount']
    feasible=[v for v,n in minimum_lengths(drawer).items() if v>0 and (i['cap'] is None or n<=i['cap'])]
    def evidence(value):
        if value is None:return None
        r=quote(drawer,value,policy=i['policy'],cap=i['cap'])
        if r['outcome']!='ready':raise ValueError('neighbor did not reproduce')
        return {'amount_cents':value,'distance_cents':abs(value-target),'use':r['use'],'left':r['left']}
    return {'id':case['id'],'requested_cents':target,'requested_outcome':case['expected']['outcome'],
            'below':evidence(max((v for v in feasible if v<target),default=None)),
            'above':evidence(min((v for v in feasible if v>target),default=None))}
