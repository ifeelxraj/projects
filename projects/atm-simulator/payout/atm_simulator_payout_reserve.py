"""Hard reserves differ from a soft preference: held notes are physically present but unavailable."""

from .atm_simulator_payout import Drawer, integer, quote


def held_quote(drawer, amount, holds, *, policy, cap):
    held={}
    for face,number in holds:
        if face not in drawer.faces or face in held: raise ValueError('hold each existing face at most once')
        held[face]=integer(number,0,drawer.counts[drawer.faces.index(face)],'held notes')
    locked=tuple(held.get(f,0) for f in drawer.faces)
    spendable=tuple(n-h for n,h in zip(drawer.counts,locked))
    r=quote(Drawer(drawer.faces,spendable),amount,policy=policy,cap=cap)
    r['left']=[n+h for n,h in zip(r['left'],locked)]
    return r,{'held':list(locked),'spendable':list(spendable)}
