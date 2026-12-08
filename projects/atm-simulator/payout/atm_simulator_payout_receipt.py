"""Portable, reproducible evidence for a fictional drawer case. Not a receipt for real money."""

from hashlib import sha256
import json
from pathlib import Path
from stat import S_ISREG
from .atm_simulator_payout_cases import compact

FORMAT='ATM simulator payout check v1'
LIMIT=16384


def arguments(case):
    i=case['inputs'];args=[str(i['amount'])]
    for f,n in zip(i['faces'],i['stock']):args.extend(('--cassette',f'{f}:{n}'))
    args.extend(('--policy',i['policy'],'--require-ready'))
    if i['cap'] is not None:args.extend(('--max-notes',str(i['cap'])))
    return args


def receipt(case):
    evidence=case['expected'];i=case['inputs'];paid=i['amount'] if evidence['use'] is not None else 0
    physical=lambda stock:sum(f*n for f,n in zip(i['faces'],stock))
    before,after=physical(i['stock']),physical(evidence['left'])
    if before-after!=paid:raise ValueError('physical balances do not reconcile')
    return {'format':FORMAT,'case':case['id'],'arguments':arguments(case),'status':0 if paid else 3,
            'opening_cents':before,'hypothetical_payout_cents':paid,'closing_cents':after,
            'evidence':evidence,'case_sha256':sha256(compact(case).encode()).hexdigest()}


def distinct(pairs):
    result={}
    for key,val in pairs:
        if key in result:raise ValueError('duplicate receipt key')
        result[key]=val
    return result


def read_receipt(path):
    p=Path(path)
    if not S_ISREG(p.stat().st_mode):raise ValueError('choose a regular receipt file')
    with p.open('rb') as f:data=f.read(LIMIT+1)
    if len(data)>LIMIT:raise ValueError('receipt exceeds 16 KiB')
    try:return json.loads(data.decode('utf-8'),object_pairs_hook=distinct)
    except RecursionError as exc:raise ValueError('receipt is too deeply nested') from exc


def verify(doc,books,replay):
    if not isinstance(doc,dict) or doc.get('format')!=FORMAT or not isinstance(doc.get('case'),str):
        raise ValueError('not a payout workbook receipt')
    case,_=replay(books,doc['case']);expected=receipt(case)
    # Compare JSON representations so True does not silently substitute for the number 1.
    if compact(expected)!=compact(doc):raise ValueError('receipt differs from the reproduced worked case')
    return {'case':case['id'],'reproduced':True,'case_sha256':expected['case_sha256']}
