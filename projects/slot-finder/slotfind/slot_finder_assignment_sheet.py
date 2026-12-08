"""Offline, script-free allocation evidence. Display the shortage subset, not a claim about blame."""

from html import escape
from .slot_finder_venue import report

STYLE='''
*{box-sizing:border-box}:root{font:16px/1.5 system-ui,sans-serif;background:#f1f2e9;color:#183037}
body{max-width:55rem;margin:auto;padding:clamp(.75rem,3vw,2rem)}header{border-top:5px solid #19675c}
.kicker{font-weight:700;color:#19675c}h1,h2,h3{line-height:1.15}section,article{border:1px solid #bccac5;background:white;padding:.8rem;margin:.65rem 0}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:.5rem}article{border-left:4px solid #346b69}
h1,h2,h3,p,li,dd,dt{overflow-wrap:anywhere}dd{margin:0;font-weight:650}dl{margin:0}dt{color:#37534d}.missing{border-left-color:#98542a}
@media print{:root{background:white}body{padding:0;font-size:10.5pt}article,section{break-inside:avoid}h2{break-after:avoid}}
'''


def inline_names(names):
    return ' · '.join(escape(v) for v in names) if names else 'None'


def sheet(ctx,args=None):
    i=ctx.case['inputs'];plan=report(ctx.venue,ctx.when,i['policy']);cards=[]
    for a in plan['assignments']:
        missing=a['room'] is None
        cards.append(f'''<article class="{'missing' if missing else 'placed'}"><h3>{escape(a['session'])}</h3><dl>
<dt>Assigned room</dt><dd>{'Not placed' if missing else escape(a['room'])}</dd>
<dt>Eligible for the entire interval</dt><dd>{inline_names(a['eligible'])}</dd></dl></article>''')
    s=plan['shortage']
    if s is None:witness='<p>All sessions have distinct rooms. No shortage certificate is needed.</p>'
    else:witness=f'''<p>These {len(s['sessions'])} sessions can collectively use only {len(s['rooms'])} rooms. At least {s['missing']} must miss out.</p>
<dl><dt>Constrained sessions</dt><dd>{inline_names(s['sessions'])}</dd><dt>Whole-interval room choices</dt><dd>{inline_names(s['rooms'])}</dd></dl>'''
    ident=escape(ctx.case['id']);return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>{ident} · Room allocation</title><style>{STYLE}</style></head>
<body><header><p class="kicker">SLOT FINDER / ROOM ALLOCATION / {ident}</p><h1>{escape(ctx.chapter.card['title'])}</h1><p>{escape(ctx.chapter.card['question'])}</p></header><main>
<section><h2>{plan['seated']} of {plan['requested']} sessions placed</h2><p>{escape(str(ctx.when))} · {escape(i['demand'])} roster · {escape(i['policy'])} booking policy.</p></section>
<h2>One maximum assignment</h2><div class="cards">{''.join(cards)}</div><section><h2>Why can't more fit?</h2>{witness}</section></main>
<footer>Fictional rooms and sessions. Eligible alternatives cannot necessarily be combined. Alphabetical ties give a reproducible plan, not a priority policy or a booking.</footer></body></html>\n'''
