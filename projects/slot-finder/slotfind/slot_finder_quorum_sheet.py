"""A self-contained, printable case sheet. All dynamic text is HTML-escaped."""

from html import escape
from .slot_finder_time_ranges import clock


CSS = '''
:root{font-family:system-ui,sans-serif;color:#182e37;background:#f2f4f0}body{max-width:54rem;margin:auto;padding:clamp(1rem,4vw,3rem)}
h1,h2{line-height:1.15}header{border-bottom:4px solid #216653;padding-bottom:1rem}.kicker{font-weight:700;color:#226452}
section{margin:1.5rem 0}table{background:white;border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
th,td{padding:.55rem;text-align:left;border-bottom:1px solid #ced8d4;vertical-align:top;overflow-wrap:anywhere}th{background:#e5eeea}
caption{text-align:left;font-weight:bold;padding:.4rem 0}p,li{line-height:1.45}.note{border-left:3px solid #c49c54;padding-left:.8rem}
@media print{:root{background:white}body{padding:0;font-size:10pt}tr{break-inside:avoid}h2{break-after:avoid}thead{display:table-header-group}}
'''


def table(caption, heads, rows):
    head = ''.join('<th scope="col">'+escape(h)+'</th>' for h in heads)
    body = ''.join('<tr>'+''.join('<td>'+escape(str(c))+'</td>' for c in row)+'</tr>' for row in rows)
    return f'<table><caption>{escape(caption)}</caption><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'


def sheet(spec, case, day, starts):
    i, scores = case['inputs'], case['expected']
    choices = [(clock(t), clock(t+i['duration']), ', '.join(rooms)) for t,rooms in starts]
    miss = scores['first_relay']
    if miss is None:
        relay = '<p>No grid start in this case has a sufficient minute headcount but an insufficient stable cohort.</p>'
    else:
        runs = day.witness(miss,i['duration'])
        relay = (f'<p>At {clock(miss)}, the minute headcount meets the threshold, but the same rooms do not stay free.</p>'
                 + table('Who is free during this request?', ('From','Until','Rooms'),
                         [(r['from'], r['until'], ', '.join(r['rooms'])) for r in runs]))
    bookings = table('Raw booking evidence (before applying policy)', ('Room','Interval','Status'),
                     [(b.resource,str(b.interval),b.status) for b in day.entries])
    result = table('Every qualifying option',('Start','End','Rooms free throughout'),choices) if choices else '<p><strong>No valid starts.</strong> Do not substitute a relay between rooms.</p>'
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>{escape(case['id'])} · Room quorum clinic</title><style>{CSS}</style></head><body>
<header><p class="kicker">SLOT FINDER / ROOM QUORUM CLINIC · {escape(case['id'])}</p><h1>{escape(spec['title'])}</h1><p>{escape(spec['question'])}</p></header>
<main><section><h2>Meeting brief</h2><p>Find at least <strong>{i['required']} continuous hosts</strong> for {i['duration']} minutes. Policy: {escape(i['policy'])}. Timing shift: {i['delay']:+} minutes.</p>
<p>Work: {escape(', '.join(map(str,day.windows)))}. All-room blocks: {escape(', '.join(map(str,day.manual)) or 'none')}. Grid: every {day.step} minutes, anchored at {clock(day.anchor)}.</p><p>{escape(spec['pivot'])}</p></section>
<section><h2>{len(choices)} qualifying starts</h2>{result}</section><section><h2>Check the headcount</h2>{relay}</section><section><h2>Calendar</h2>{bookings}</section></main>
<footer><p class="note">Fictional one-day schedule, computed offline. Alternatives are not reservations. End times are exclusive.</p></footer></body></html>\n'''
