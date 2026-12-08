"""Serve a hypothetical FIFO queue with isolated local stock; a refusal never consumes notes."""

import argparse
import json
import sys
from .atm_simulator_payout import Drawer, POLICIES, quote
from .atm_simulator_payout_command import cassette, natural


def serve(drawer, requests, *, policy='fewest-large', cap=None):
    if not 1 <= len(requests) <= 250: raise ValueError('supply one through 250 requests')
    opening=drawer;rows=[];paid=0;successes=0
    for index,amount in enumerate(requests,1):
        before=drawer; result=quote(drawer,amount,policy=policy,cap=cap)
        if result['use'] is not None:
            drawer=Drawer(drawer.faces,tuple(result['left']));paid+=amount;successes+=1
        rows.append({'position':index,'amount_cents':amount,'before':list(before.counts),'quote':result})
    if opening.balance-drawer.balance!=paid: raise ValueError('cash conservation failed')
    return {'faces':list(drawer.faces),'opening':list(opening.counts),'closing':list(drawer.counts),
            'served':successes,'declined':len(rows)-successes,'paid_cents':paid,'requests':rows}


def compare_order(drawer, requests, *, policy='fewest-large', cap=None):
    """Two independent runs. Compare outcomes by original position, not by amount."""
    forward=serve(drawer,requests,policy=policy,cap=cap)
    reverse=serve(drawer,requests[::-1],policy=policy,cap=cap)
    changed=[left['position'] for left,right in zip(forward['requests'],reversed(reverse['requests']))
             if left['quote']['outcome']!=right['quote']['outcome']]
    return {'forward':forward,'reverse':reverse,'reverse_original_order':list(range(len(requests),0,-1)),
            'changed_request_numbers':changed,'served_delta':reverse['served']-forward['served']}


def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('amounts',nargs='+',type=natural)
    p.add_argument('--cassette',action='append',required=True,type=cassette,metavar='CENTS:COUNT')
    p.add_argument('--policy',choices=POLICIES,default=POLICIES[0]);p.add_argument('--max-notes',type=natural)
    p.add_argument('--compare-reversed',action='store_true',help='replay both orders from the same opening float')
    a=p.parse_args(argv)
    try:
        faces,stock=zip(*sorted(a.cassette,reverse=True));d=Drawer(faces,stock)
        simulate=compare_order if a.compare_reversed else serve
        result=simulate(d,a.amounts,policy=a.policy,cap=a.max_notes)
        print(json.dumps(result,indent=2));return 0
    except (OSError,ValueError) as exc:
        print('Queue not quoted: '+str(exc),file=sys.stderr);return 2


if __name__=='__main__':
    sys.exit(main())
