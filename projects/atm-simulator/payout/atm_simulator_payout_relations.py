"""Cross-case checks, independent of both payout solvers: vary one condition and compare stored claims."""

import json
from .atm_simulator_payout_cases import COUNT, STATES, POLICIES, inputs


def require(value, message):
    if not value:raise ValueError(message)


def review(folder,spec):
    rows={};decisions=0
    for path in sorted(folder.glob('atm_simulator_payout_*.jsonl')):
        for line in path.read_text(encoding='utf-8').splitlines():
            c=json.loads(line);decisions+=1;i=c['inputs'];e=c['expected'];amount=i['amount'];key=i['state'],amount,i['policy'],i['cap']
            require(i==inputs(spec,decisions) and c['id']==f"{spec['code']}-{decisions:04}" and key not in rows,'wrong order or repeated coordinate')
            use=e['use'];stock=i['stock'];left=e['left'];faces=i['faces']
            require(all(type(n) is int and n>=0 for n in left) and len(left)==len(stock),'invalid remaining stock')
            if use is None:require(left==stock and e['outcome']!='ready' and not e['eligible_plans'],'refusal consumed stock')
            else:
                require(len(use)==len(stock) and all(type(n) is int and n>=0 for n in use) and left==[n-v for n,v in zip(stock,use)] and sum(f*n for f,n in zip(faces,use))==amount,'payout does not conserve cash')
                require(e['outcome']=='ready' and (i['cap'] is None or sum(use)<=i['cap']),'payout exceeds note cap')
                if i['policy'].startswith('fewest-'):require(sum(use)==e['minimum_notes'],'fewest-note policy used too many')
            rows[key]=e
    require(decisions==COUNT,'incomplete drawer');cap=spec['cap'];cap_pairs=refills=0
    for state in STATES:
        for amount in spec['requests']:
            anchor=rows[state,amount,POLICIES[0],None]
            for policy in POLICIES:
                free,bound=(rows[state,amount,policy,c] for c in (None,cap));cap_pairs+=1
                require(anchor['exact_plans']==free['exact_plans']==bound['exact_plans']==free['eligible_plans'] and anchor['minimum_notes']==free['minimum_notes']==bound['minimum_notes'],'objective or cap changed physical possibilities')
                require(bound['eligible_plans']==rows[state,amount,POLICIES[0],cap]['eligible_plans']<=free['eligible_plans'],'cap expanded the candidate set or depended on the policy')
                if free['use'] is not None and sum(free['use'])<=cap:require(free['use']==bound['use'],'still-eligible optimum was lost')
    for refill in ('small-refill','large-refill'):
        for amount in spec['requests']:
            for policy in POLICIES:
                for c in (None,cap):
                    before,after=rows['opening',amount,policy,c],rows[refill,amount,policy,c];refills+=1
                    require(before['exact_plans']<=after['exact_plans'] and before['eligible_plans']<=after['eligible_plans'],'adding stock removed an available mix')
                    if before['minimum_notes'] is not None:require(after['minimum_notes'] is not None and after['minimum_notes']<=before['minimum_notes'],'adding stock made the shortest payout longer')
    return {'chapter':spec['code'],'decisions':decisions,'cap_pairs':cap_pairs,'refill_pairs':refills}
