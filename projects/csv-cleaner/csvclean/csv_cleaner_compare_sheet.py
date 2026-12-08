"""A printable evidence sheet for a fictional comparison. No scripts, URLs or account access."""

from html import escape
import json

STYLE = '''
:root{font:16px/1.5 system-ui,sans-serif;color:#172b30;background:#f4f2eb}*{box-sizing:border-box}
body{max-width:56rem;margin:auto;padding:clamp(.75rem,3vw,2.2rem)}header{border-top:5px solid #245f62}h1,h2,h3{line-height:1.15}
.kicker{color:#245f62;font-weight:700}.summary,.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:.65rem}
.panel,article{background:#fff;border:1px solid #c6ceca;padding:.85rem;margin:.65rem 0}article{border-left:4px solid #a26736}
code{white-space:pre-wrap;overflow-wrap:anywhere;font: .91em/1.5 ui-monospace,monospace}p,dt,dd,h3{overflow-wrap:anywhere}dd{margin:0;font-weight:bold}dt{color:#385254}
@media print{body{padding:0;font-size:10pt}:root{background:white}article,.panel{break-inside:avoid}h2,h3{break-after:avoid}}
'''


def tokens(row):
    return '<code>'+escape(json.dumps(row,ensure_ascii=False))+'</code>'


def residuals(entries):
    if not entries:return '<p>None.</p>'
    return '<ul>'+''.join('<li>'+tokens(e['values'])+' × '+str(e['copies'])+'</li>' for e in entries)+'</ul>'


def sheet(case,pair,result):
    e,i,s=case['expected'],case['inputs'],result.summary
    changes=[]
    for g in result.groups:
        if g['kind']=='equal':continue
        changes.append(f'''<article><h3>{tokens(g['key'])}</h3><p>{escape(g['kind'])} · Matched copies: {g['matched']}</p>
<div class="pair"><section><h4>Before only</h4>{residuals(g['before'])}</section><section><h4>After only</h4>{residuals(g['after'])}</section></div></article>''')
    items=[('Before rows',s['before_rows']),('After rows',s['after_rows']),('Matched copies',s['matched_rows']),
           ('Before only',s['before_only']),('After only',s['after_only']),('Differing keys',e['different_keys'])]
    cards=''.join(f'<div class="panel"><dt>{label}</dt><dd>{n}</dd></div>' for label,n in items)
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>{escape(case['id'])} · CSV reconciliation</title><style>{STYLE}</style></head>
<body><header><p class="kicker">CSV CLEANER / COMPARISON SHEET · {escape(case['id'])}</p><h1>{escape(pair.spec['title'])}</h1><p>{escape(pair.spec['question'])}</p></header>
<main><section><h2>What was compared?</h2><p>{escape(i['edit'])} edit · {escape(i['delivery'])} delivery · {escape(i['view'])} view · {escape(i['policy'])} policy.</p>
<p>Key columns: {tokens(result.keys)}<br>Payload columns: {tokens(result.values)}</p><dl class="summary">{cards}</dl></section>
<section><h2>Residual evidence</h2>{''.join(changes) or '<p>No residuals under this projection and normalization policy.</p>'}</section></main>
<footer><p>Cancel identical occurrences first. Never infer who changed a row from its position. A two-sided residual with multiple copies stays unpaired. These are fictional exports, not customer records.</p></footer></body></html>\n'''
