"""Trace one key only on the fictional workbook's pristine logical source records."""

from .csv_cleaner_reconcile import text_rule
from .csv_cleaner_reconcile_cases import VIEWS, POLICIES


def key_trace(case, pair, result, supplied):
    i=case['inputs']; ki,vi=VIEWS[i['view']]; kr=text_rule(POLICIES[i['policy']][0])
    if len(supplied)!=len(ki) or any(not k.strip() for k in supplied):
        raise ValueError('give one nonblank component per key column, in order')
    key=[kr(x) for x in supplied]
    group=next((g for g in result.groups if g['key']==key),None)
    if group is None: raise ValueError('key not present in either fictitious snapshot')
    def positions(rows):
        return [{'record':n,'raw_key':[r[j] for j in ki],'raw_values':[r[j] for j in vi]}
                for n,r in enumerate(rows,1) if [kr(r[j]) for j in ki]==key]
    # Comparing column values is justified only after a single copy remains on both sides.
    fields=None
    if group['kind']=='one-for-one':
        fields=[{'column':name,'before':a,'after':b} for name,a,b in zip(result.values,
                group['before'][0]['values'],group['after'][0]['values']) if a!=b]
    return {'id':case['id'],'key_columns':list(result.keys),'value_columns':list(result.values),
            'group':group,'before_records':positions(pair.left),'after_records':positions(pair.right),
            'one_for_one_fields':fields}
