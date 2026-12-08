"""Export a checked, fictional brief and data-only arguments for the public command."""

from hashlib import sha256
import json
from pathlib import Path
from .slot_finder_venue import report


def data(obj):
    return (json.dumps(obj,ensure_ascii=False,indent=2)+'\n').encode('utf-8')


def files(ctx):
    brief=data(ctx.brief);policy=ctx.case['inputs']['policy'];r=report(ctx.venue,ctx.when,policy)
    manifest={'format':'Slot Finder simultaneous allocation v1','case':ctx.case['id'],
              'arguments':['allocate',str(ctx.when),'--brief','brief.json','--policy',policy,'--require-all'],
              'brief_sha256':sha256(brief).hexdigest(),'status':0 if r['complete'] else 3,'allocation':r}
    return {'brief.json':brief,'manifest.json':data(manifest)}


def export(ctx,args):
    parts=files(ctx);p=Path(args.directory);p.mkdir()
    for name,content in parts.items():
        with (p/name).open('xb') as f:f.write(content)
    return {'id':ctx.case['id'],'directory':str(p),'files':list(parts)}
