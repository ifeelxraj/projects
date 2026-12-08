"""Render numeric case evidence for reading or printing; no external resources or page scripts."""

from html import escape

REASONS={
    'ready':'A complete exact mix is available within the note limit.',
    'short-stock':'Even the full available value is below the request. No notes are used.',
    'no-exact-mix':'The value is there, but no combination makes exactly this amount. No notes are used.',
    'note-limit':'Exact mixes exist, but every one exceeds the note limit. No notes are used.',
}
STYLE='''
*{box-sizing:border-box}:root{background:#f5f1e7;color:#1a2e33;font:16px/1.5 system-ui,sans-serif}
body{max-width:48rem;margin:auto;padding:clamp(.75rem,3vw,2.2rem)}header{border-top:.35rem solid #205b56}
h1,h2{line-height:1.18}p,h1,h2{overflow-wrap:anywhere}.eyebrow{font-weight:bold;color:#205b56}
section{padding:.8rem;background:white;margin:1rem 0;border:1px solid #c7ceca}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
caption{text-align:left;font-weight:bold}th,td{text-align:right;padding:.2rem;border-bottom:1px solid #c7ceca}th[scope=row]{text-align:left}
dl{display:grid;grid-template-columns:minmax(6em,1fr) 1fr;gap:.3em}dd{margin:0;font-weight:600}footer{font-size:.9em}
@media print{:root{background:white}body{padding:0;font-size:11pt}section{break-inside:avoid}}
'''


def sheet(case,spec):
    i,e=case['inputs'],case['expected'];ident=escape(case['id']);used=e['use']
    rows=''.join(f'<tr><th scope="row">{f}</th><td>{n}</td><td>{used[j] if used is not None else 0}</td><td>{e["left"][j]}</td></tr>' for j,(f,n) in enumerate(zip(i['faces'],i['stock'])))
    notes=str(e['minimum_notes']) if e['minimum_notes'] is not None else 'No exact mix'
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>{ident} · Cash drawer</title><style>{STYLE}</style></head>
<body><header><p class="eyebrow">CASH DRAWER WORKBOOK / {ident}</p><h1>{escape(spec['title'])}</h1><p>{escape(spec['question'])}</p></header><main>
<section><h2>{i['amount']} cents · {escape(e['outcome'])}</h2><p>{REASONS[e['outcome']]}</p><p>State: {escape(i['state'])} · Objective: {escape(i['policy'])} · Note cap: {i['cap'] if i['cap'] is not None else 'none'}</p>
<table><caption>Hypothetical note counts</caption><thead><tr><th>Face (¢)</th><th>Start</th><th>Used</th><th>Left</th></tr></thead><tbody>{rows}</tbody></table></section>
<section><h2>Why this result?</h2><dl><dt>Exact mixes</dt><dd>{e['exact_plans']}</dd><dt>Within cap</dt><dd>{e['eligible_plans']}</dd><dt>Fewest notes before cap</dt><dd>{notes}</dd></dl><p>Mixes count physical note quantities, not the order of notes. Apply the cap first; then apply the objective to eligible exact mixes.</p></section></main>
<footer>Fictional stock in integer cents. A quote neither withdraws from an account nor reserves any real cash.</footer></body></html>\n'''
