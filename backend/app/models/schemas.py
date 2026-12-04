from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field

def _utcnow() -> datetime:
    return datetime.now(timezone.utc)

class HealthResponse(BaseModel):
    status: str = "ok"
    app: str
    environment: str
    version: str

class OllamaHealth(BaseModel):
    reachable: bool
    base_url: str
    models_available: list[str] = Field(default_factory=list)
    sieve_model_present: bool = False
    rag_model_present: bool = False
    detail: Optional[str] = None

class ChatMessage(BaseModel):
    role: str
    content: str = Field(min_length=1, max_length=8000)

class ChatRequest(BaseModel):

    session_id: str = Field(min_length=1, max_length=128)
    message: str = Field(min_length=1, max_length=8000)
    history: list[ChatMessage] = Field(default_factory=list)

class SieveVerdict(str, Enum):

    SAFE = "safe"
    BORDERLINE = "borderline"
    UNSAFE = "unsafe"
    ERROR = "error"

class ChatResponse(BaseModel):
    session_id: str
    reply: str

    verdict: Optional[SieveVerdict] = None
    threat_score: Optional[float] = None
    routed_to: Optional[str] = None
    decided_by: Optional[str] = None
    matched_taxonomy: Optional[str] = None
    matched_guardrail: Optional[str] = None
    latency_ms: Optional[float] = None
    timestamp: datetime = Field(default_factory=_utcnow)
