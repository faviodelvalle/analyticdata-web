"""Isolated synthetic example. No networks, purchases, external data or production writes."""
from dataclasses import dataclass
from typing import Optional
@dataclass(frozen=True)
class Source:
    name: str
    approved: bool
    territories: tuple[str, ...]
    leagues: tuple[str, ...]
    definitions: tuple[str, ...]
    priority: int
    remaining: int
@dataclass(frozen=True)
class Observation:
    source: str
    fixture: str
    definition: str
    value: Optional[int]
    received_ts: int
def eligible(s, territory, league, definition):
    return (s.approved and territory in s.territories and league in s.leagues
            and definition in s.definitions)
def plan_fetch(sources, territory, league, definition):
    return [s.name for s in sorted(sources, key=lambda s: (s.priority,s.name))
            if eligible(s,territory,league,definition) and s.remaining > 0]
def choose(sources, observations, *, territory, league, fixture, definition, now, ttl):
    allowed = {s.name:s for s in sources if eligible(s,territory,league,definition)}
    ranked = sorted(allowed.values(), key=lambda s:(s.priority,s.name))
    pool = [o for o in observations if o.source in allowed and o.fixture==fixture
            and o.definition==definition and o.value is not None and 0 <= now-o.received_ts]
    if not pool:
        return {"state":"unavailable","value":None,"source":None}
    fresh = [o for o in pool if now-o.received_ts <= ttl]
    options = fresh or pool
    chosen = min(options,key=lambda o:(allowed[o.source].priority,-o.received_ts,o.source))
    # Compare freshest observation for each eligible source, not historical revisions.
    latest = {}
    for o in sorted(fresh,key=lambda o:o.received_ts):
        latest[o.source] = o
    if len({o.value for o in latest.values()}) > 1:
        return {"state":"conflict","value":None,"source":None}
    return {"state":"fresh" if fresh else "stale","value":chosen.value,
            "source":chosen.source,"received_ts":chosen.received_ts,
            "fallback":bool(ranked and chosen.source!=ranked[0].name)}
