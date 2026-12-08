"""Compare objectives without changing the request, cap or opening stock."""

from .atm_simulator_payout import Drawer, POLICIES, quote
from .atm_simulator_payout_cases import reference


def compare(case):
    i=case['inputs'];drawer=Drawer(tuple(i['faces']),tuple(i['stock']));rows=[]
    for policy in POLICIES:
        result=quote(drawer,i['amount'],policy=policy,cap=i['cap'])
        if result!=reference(dict(i,policy=policy)): raise ValueError('alternative payout did not reproduce')
        use=result['use'];rows.append({'policy':policy,'use':use,'notes':None if use is None else sum(use),'left':result['left']})
    return {'id':case['id'],'faces':list(drawer.faces),'amount_cents':i['amount'],'cap':i['cap'],
            'outcome':result['outcome'],'exact_plans':result['exact_plans'],'eligible_plans':result['eligible_plans'],
            'distinct_choices':len({tuple(r['use']) for r in rows if r['use'] is not None}),'policies':rows}
