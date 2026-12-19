"""Synthetic-only example of a provider-neutral descriptive metric contract."""
from dataclasses import dataclass
from math import isfinite
from collections.abc import Mapping
from typing import Any

@dataclass(frozen=True)
class Point:
    source: str
    source_id: str
    fixture_id: str
    participant_id: str
    period: str
    minute: int
    value: float
    received_at: str

def normalize(records: list[dict[str,Any]], *, allowed_fixture: str,
              allowed_participants: set[str], received_at: str):
    """Accept only explicit mappings and canonical periods. No coercion of null.
    Correction conflict removes ambiguous point and records its ID; retain raw
    payload separately if permitted by license. No inference of minute or period.
    """
    points: dict[str,Point] = {}
    conflict_ids: set[str] = set()
    issues: list[tuple[str,str]] = []
    for r in records:
        if not isinstance(r, Mapping):
            issues.append(("", "invalid_record")); continue
        sid = r.get("source_id")
        fixture = r.get("fixture_id")
        participant = r.get("participant_id")
        period = r.get("period")
        minute = r.get("minute")
        value = r.get("value")
        if not isinstance(sid,str) or not sid:
            issues.append(("", "invalid_source_id")); continue
        if fixture != allowed_fixture or not isinstance(participant,str) or participant not in allowed_participants:
            issues.append((sid, "mapping_unverified")); continue
        if period not in ("1H","2H","ET1","ET2") or type(minute) is not int or minute < 0:
            issues.append((sid,"time_unverified")); continue
        if type(value) not in (int,float) or not isfinite(value) or value < 0:
            issues.append((sid,"invalid_value")); continue
        p=Point("synthetic",sid,fixture,participant,period,minute,float(value),received_at)
        if sid in conflict_ids:
            issues.append((sid,"unresolved_conflict")); continue
        if sid in points and points[sid] != p:
            points.pop(sid); conflict_ids.add(sid)
            issues.append((sid,"conflicting_revision")); continue
        points.setdefault(sid,p)
    rank={"1H":0,"2H":1,"ET1":2,"ET2":3}
    return sorted(points.values(),key=lambda p:(rank[p.period],p.minute,p.participant_id,p.source_id)),issues
