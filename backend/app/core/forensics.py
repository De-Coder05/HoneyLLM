"""Forensic logging — append-only JSONL of every sieve decision.

rules.md §2: every rerouted session must be logged with enough metadata to feed
the dashboard and the guardrail-synthesis pipeline. rules.md §3: a logging
failure must NEVER block the chat path — so writes are best-effort and swallow
their own errors (logged, not raised).

Phase 2 writes here; Phase 5 builds the real store + dashboard on top. Both safe
and unsafe decisions are recorded (not just attacks) so benign/attack ratios and
false-positive review are possible later.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)
_BACKEND_DIR = Path(__file__).resolve().parents[2]


def resolve_log_path(log_path: Optional[Path] = None) -> Path:
    """Resolve relative forensic_log_path against backend/ so CWD never splits logs."""
    p = Path(log_path) if log_path is not None else Path(get_settings().forensic_log_path)
    return p if p.is_absolute() else (_BACKEND_DIR / p).resolve()


def load_quarantined_sessions(log_path: Optional[Path] = None) -> set[str]:
    """Hydrate sticky-quarantined session IDs from the append-only forensic log."""
    path = resolve_log_path(log_path)
    quarantined: set[str] = set()
    if not path.exists():
        return quarantined
    try:
        with path.open(encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    ev = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if ev.get("routed_to") == "mirror_maze" and ev.get("session_id"):
                    quarantined.add(ev["session_id"])
    except OSError as exc:
        logger.error("Failed reading quarantine state from %s: %s", path, exc)
    return quarantined


def record_event(
    *,
    session_id: str,
    message: str,
    verdict: str,
    threat_score: Optional[float],
    routed_to: str,
    decided_by: Optional[str],
    matched_taxonomy: Optional[str],
    guard_categories: Optional[list[str]],
    sieve_latency_ms: Optional[float],
    total_latency_ms: Optional[float],
    client_ip: Optional[str],
    matched_guardrail: Optional[str] = None,
) -> None:
    """Append one event. Best-effort: never raises to the caller."""
    event: dict[str, Any] = {
        "ts": datetime.now(timezone.utc).isoformat(),
        "session_id": session_id,
        # Store the prompt for guardrail synthesis (Phase 4) and review. This is
        # synthetic-demo data; a real deployment would apply retention/PII rules.
        "message": message,
        "verdict": verdict,
        "threat_score": threat_score,
        "routed_to": routed_to,
        "decided_by": decided_by,
        "matched_taxonomy": matched_taxonomy,
        "matched_guardrail": matched_guardrail,
        "guard_categories": guard_categories,
        "sieve_latency_ms": sieve_latency_ms,
        "total_latency_ms": total_latency_ms,
        "client_ip": client_ip,
    }
    try:
        path = resolve_log_path()
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("a", encoding="utf-8") as f:
            f.write(json.dumps(event) + "\n")
    except OSError as exc:  # disk full, permissions, etc. — degrade observability only
        logger.error("Forensic log write failed (non-blocking): %s", exc)
