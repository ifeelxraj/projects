"""Maximum one-session/one-room matching, a deterministic optimum, and a shortage certificate."""

from dataclasses import dataclass
from functools import lru_cache


@dataclass(frozen=True)
class Match:
    assigned: tuple       # room index for each session, None when unseated
    count: int
    short_sessions: tuple
    short_rooms: tuple


def maximum(edges, first, available):
    """Augment rather than irrevocably giving each session its first free room."""
    owner = {}

    def place(session, seen):
        for room in edges[session]:
            if room not in available or room in seen:
                continue
            seen.add(room)
            if room not in owner or place(owner[room], seen):
                owner[room] = session
                return True
        return False

    for session in range(first, len(edges)):
        place(session, set())
    return len(owner)


@lru_cache(maxsize=4096)
def solve(edges, rooms):
    """Sorted tuple edges; room order breaks ties, with an empty assignment ranked last."""
    if type(rooms) is not int or not 0 <= rooms <= 32 or len(edges) > 32:
        raise ValueError('use at most 32 rooms and 32 sessions')
    for row in edges:
        if any(type(r) is not int or not 0 <= r < rooms for r in row) or tuple(sorted(set(row))) != row:
            raise ValueError('room indices must be sorted, unique and in range')
    free = set(range(rooms)); best = maximum(edges, 0, free)
    needed = best; chosen = []
    for i, row in enumerate(edges):
        selected = None
        for r in row:
            if r in free and needed and 1 + maximum(edges, i+1, free-{r}) == needed:
                selected = r; free.remove(r); needed -= 1
                break
        chosen.append(selected)
    if needed:
        raise ValueError('could not reconstruct optimum')

    # From unmatched sessions, traverse all eligible rooms and their current owners.
    # In a maximum matching no reachable room can be free (that would be an augmenting path).
    owners = {r:i for i,r in enumerate(chosen) if r is not None}
    pending = [i for i,r in enumerate(chosen) if r is None]
    sessions, neighbors = set(pending), set()
    while pending:
        for r in edges[pending.pop()]:
            if r in neighbors: continue
            neighbors.add(r)
            if r not in owners: raise ValueError('nonmaximum allocation')
            other = owners[r]
            if other not in sessions:
                sessions.add(other); pending.append(other)
    if len(sessions)-len(neighbors) != len(edges)-best:
        raise ValueError('shortage certificate does not reconcile')
    return Match(tuple(chosen), best, tuple(sorted(sessions)), tuple(sorted(neighbors)))
