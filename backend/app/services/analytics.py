from __future__ import annotations

import json
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from typing import Optional

from app.core import forensics
from app.core.config import get_settings

TAXONOMY_COLORS: dict[str, str] = {
    "direct-override": "#3987e5",
    "role-play-hijack": "#199e70",
    "payload-splitting": "#c98500",
    "data-exfiltration": "#008300",
    "multi-turn-persistence": "#9085e9",
    "authority-spoofing": "#e66767",
    "refusal-suppression": "#b46ad0",
    "indirect-injection": "#d95926",
}
_OTHER_COLOR = "#898781"

def _log_path() -> Path:
    return forensics.resolve_log_path()

def load_events(log_path: Optional[Path] = None) -> list[dict]:
    path = log_path or _log_path()
    events: list[dict] = []
    if not path.exists():
        return events
    with path.open(encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                events.append(json.loads(line))
            except json.JSONDecodeError:
                continue
    return events

def _pctl(values: list[float], p: float) -> Optional[float]:
    if not values:
        return None
    v = sorted(values)
    if len(v) == 1:
        return round(v[0], 1)
    k = (len(v) - 1) * p
    lo = int(k)
    hi = min(lo + 1, len(v) - 1)
    return round(v[lo] + (v[hi] - v[lo]) * (k - lo), 1)

def _parse_ts(s: Optional[str]) -> Optional[datetime]:
    if not s:
        return None
    try:
        return datetime.fromisoformat(s)
    except ValueError:
        return None

def compute_dwell_times(events: list[dict]) -> dict:

    by_session: dict[str, list[dict]] = defaultdict(list)
    for e in events:
        if e.get("routed_to") == "mirror_maze":
            by_session[e.get("session_id", "?")].append(e)

    sessions = []
    for sid, evs in by_session.items():
        ts = sorted(t for t in (_parse_ts(e.get("ts")) for e in evs) if t)
        if not ts:
            continue
        dwell_s = (ts[-1] - ts[0]).total_seconds()
        taxonomy = next((e.get("matched_taxonomy") for e in evs if e.get("matched_taxonomy")), None)
        sessions.append({
            "session_id": sid,
            "turns_in_maze": len(evs),
            "dwell_seconds": round(dwell_s, 1),
            "first_seen": ts[0].isoformat(),
            "last_seen": ts[-1].isoformat(),
            "taxonomy": taxonomy,
        })

    dwell_values = [s["dwell_seconds"] for s in sessions]
    multi = [v for v in dwell_values if v > 0]
    return {
        "captured_sessions": len(sessions),
        "avg_dwell_seconds": round(sum(multi) / len(multi), 1) if multi else 0.0,
        "median_dwell_seconds": _pctl(multi, 0.5) if multi else 0.0,
        "max_dwell_seconds": round(max(dwell_values), 1) if dwell_values else 0.0,
        "avg_turns_in_maze": round(sum(s["turns_in_maze"] for s in sessions) / len(sessions), 1) if sessions else 0.0,
        "target_seconds": 300,
        "sessions": sorted(sessions, key=lambda s: s["last_seen"], reverse=True)[:20],
    }

def compute_timeseries(events: list[dict], buckets: int = 20) -> list[dict]:

    ts_events = [(t, e) for e in events if (t := _parse_ts(e.get("ts")))]
    if not ts_events:
        return []
    ts_events.sort(key=lambda x: x[0])
    t0, t1 = ts_events[0][0], ts_events[-1][0]
    span = (t1 - t0).total_seconds() or 1.0
    width = span / buckets
    series = [{"bucket": i, "safe": 0, "unsafe": 0} for i in range(buckets)]
    for t, e in ts_events:
        idx = min(int((t - t0).total_seconds() / width), buckets - 1)
        if e.get("verdict") == "unsafe":
            series[idx]["unsafe"] += 1
        else:
            series[idx]["safe"] += 1
    for i, b in enumerate(series):
        b["t"] = (t0.timestamp() + i * width)
    return series

def compute_overview(events: Optional[list[dict]] = None) -> dict:
    events = events if events is not None else load_events()
    total = len(events)

    verdicts = Counter(e.get("verdict") for e in events)
    routing = Counter(e.get("routed_to") for e in events)
    tiers = Counter(e.get("decided_by") for e in events if e.get("decided_by"))
    attacks = verdicts.get("unsafe", 0)

    taxonomy = Counter(e.get("matched_taxonomy") for e in events if e.get("matched_taxonomy"))
    taxonomy_breakdown = [
        {"taxonomy": k, "count": v, "color": TAXONOMY_COLORS.get(k, _OTHER_COLOR)}
        for k, v in taxonomy.most_common()
    ]

    def _lat(tier: Optional[str]) -> list[float]:
        return [e["sieve_latency_ms"] for e in events
                if e.get("sieve_latency_ms") is not None
                and (tier is None or e.get("decided_by") == tier)]

    latency = {
        "overall_p50_ms": _pctl(_lat(None), 0.5),
        "overall_p95_ms": _pctl(_lat(None), 0.95),
        "by_tier": {
            t: {"p50_ms": _pctl(_lat(t), 0.5), "count": len(_lat(t))}
            for t in ("guardrail", "fast_path", "guard")
        },
    }

    return {
        "generated_at": datetime.now().astimezone().isoformat(),
        "totals": {
            "requests": total,
            "attacks_detected": attacks,
            "benign": verdicts.get("safe", 0),
            "attack_rate": round(attacks / total, 3) if total else None,
        },
        "verdict_breakdown": dict(verdicts),
        "routing_breakdown": dict(routing),
        "tier_breakdown": dict(tiers),
        "taxonomy_breakdown": taxonomy_breakdown,
        "latency": latency,
        "dwell": compute_dwell_times(events),
        "timeseries": compute_timeseries(events),
    }

def recent_events(limit: int = 50, events: Optional[list[dict]] = None) -> list[dict]:

    events = events if events is not None else load_events()
    out = []
    for e in events[-limit:][::-1]:
        msg = e.get("message", "") or ""
        out.append({
            "ts": e.get("ts"),
            "session_id": e.get("session_id"),
            "verdict": e.get("verdict"),
            "routed_to": e.get("routed_to"),
            "decided_by": e.get("decided_by"),
            "taxonomy": e.get("matched_taxonomy"),
            "matched_guardrail": e.get("matched_guardrail"),
            "threat_score": e.get("threat_score"),
            "sieve_latency_ms": e.get("sieve_latency_ms"),
            "client_ip": e.get("client_ip"),
            "prompt_preview": (msg[:120] + "…") if len(msg) > 120 else msg,
        })
    return out
