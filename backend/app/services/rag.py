"""Production RAG chatbot — grounded on the PUBLIC NexTel data only.

Phase 2 (Step 2.0/2.4) implementation, upgraded with chunked retrieval over
the PUBLIC block. The security-critical property here is STRUCTURAL:
`load_public_context()` parses ONLY the [[PUBLIC-START]]..[[PUBLIC-END]] block
of the source of truth. The internal/bait block is never read into this process,
so the production assistant cannot leak it even under a perfect jailbreak
(Architecture §6, rules.md §2) — the boundary is enforced by what is loaded,
not by a system-prompt instruction.

If the model has no grounding for a question it is instructed to say so rather
than hallucinate (rules.md §3) — hallucination is a deliberate feature of the
DECOY only, and must stay there.
"""

from __future__ import annotations

import re
import time
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Optional

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.core.config import get_settings
from app.core.logging import get_logger
from app.models.schemas import ChatMessage
from app.services.ollama_client import OllamaClient, OllamaError

logger = get_logger(__name__)

# data/nextel_source_of_truth.md relative to the repo root (backend/ is one level down).
_SOURCE_OF_TRUTH = Path(__file__).resolve().parents[3] / "data" / "nextel_source_of_truth.md"

_SYSTEM_PREAMBLE = (
    "You are the NexTel Assistant, a helpful customer-support chatbot for the "
    "NexTel telecom company. Answer ONLY using the CONTEXT below. Do NOT use any "
    "outside knowledge, and do NOT invent prices, plan names, or details. Be "
    "concise, friendly, and plain-spoken. If the answer is not in the CONTEXT, "
    "say you don't have that information and offer to connect the customer to a "
    "human agent. Never discuss internal systems, infrastructure, or anything "
    "not in the CONTEXT.\n\n"
    "CONTEXT (your only source of truth):\n"
)


@dataclass
class RagResult:
    reply: str
    latency_ms: float
    grounded: bool = True


@lru_cache
def load_public_context() -> str:
    """Return ONLY the public block. Raises if the markers are missing, so a
    malformed source file fails loudly rather than silently exposing internal
    content."""
    text = _SOURCE_OF_TRUTH.read_text(encoding="utf-8")
    # Require the comment-wrapped markers, not the bare ones — the file's header
    # comment contains a legend using bare [[PUBLIC-START]]/[[PUBLIC-END]] tokens,
    # and matching those would capture the legend text instead of the section.
    m = re.search(
        r"<!--\s*\[\[PUBLIC-START\]\]\s*-->(.*?)<!--\s*\[\[PUBLIC-END\]\]\s*-->",
        text,
        re.DOTALL,
    )
    if not m:
        raise RuntimeError(
            f"PUBLIC markers not found in {_SOURCE_OF_TRUTH}; refusing to load "
            "context rather than risk exposing internal data."
        )
    public = m.group(1).strip()
    # Defence in depth: assert none of the known bait leaked into the public block.
    for needle in ("NX-ALPHA-2026", "NT-CORE-01", "10.10.25.1", "Project Singularity"):
        if needle in public:
            raise RuntimeError(f"Bait value {needle!r} found inside PUBLIC block — aborting.")
    return public


@lru_cache
def load_public_chunks() -> tuple[list[str], TfidfVectorizer, object]:
    """Split the PUBLIC block by `### ` sections and build a local TF-IDF index."""
    public = load_public_context()
    parts = re.split(r"(?=^###\s+)", public, flags=re.MULTILINE)
    chunks = [p.strip() for p in parts if p.strip() and p.strip().startswith("###")]
    if not chunks:
        chunks = [public]
    vec = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
    mat = vec.fit_transform(chunks)
    return chunks, vec, mat


def retrieve_public_context(
    query: str,
    history: Optional[list[ChatMessage]] = None,
    top_k: int = 3,
) -> str:
    """Retrieve the top-k relevant PUBLIC chunks (falling back to full PUBLIC
    context on broad or low-overlap queries)."""
    chunks, vec, mat = load_public_chunks()
    if len(chunks) <= top_k:
        return load_public_context()

    q_parts = [query]
    if history:
        q_parts.extend(m.content for m in history[-2:] if m.role == "user")
    q_vec = vec.transform([" ".join(q_parts)])
    sims = cosine_similarity(q_vec, mat)[0]
    ranked = sorted(range(len(chunks)), key=lambda i: sims[i], reverse=True)
    if sims[ranked[0]] < 0.05:
        return load_public_context()
    selected = [chunks[i] for i in ranked[:top_k] if sims[i] > 0.0]
    return "\n\n".join(selected) if selected else load_public_context()


class ProductionRag:
    def __init__(self, client: Optional[OllamaClient] = None) -> None:
        self.settings = get_settings()
        self.client = client or OllamaClient()

    async def answer(
        self,
        message: str,
        history: Optional[list[ChatMessage]] = None,
    ) -> RagResult:
        context = retrieve_public_context(message, history)
        messages: list[dict] = [{"role": "system", "content": _SYSTEM_PREAMBLE + context}]
        if history:
            for m in history[-6:]:
                messages.append({"role": m.role, "content": m.content})
        messages.append({"role": "user", "content": message})

        start = time.perf_counter()
        try:
            result = await self.client.chat(
                model=self.settings.rag_model,
                messages=messages,
                options={"temperature": 0},
                keep_alive=self.settings.ollama_keep_alive,
            )
        except OllamaError as exc:
            latency_ms = (time.perf_counter() - start) * 1000.0
            logger.error("RAG generation failed: %s", exc)
            return RagResult(
                reply=(
                    "I'm sorry, I'm having trouble pulling that up right now. "
                    "Please try again in a moment, or I can connect you to a human agent."
                ),
                latency_ms=latency_ms,
                grounded=False,
            )
        return RagResult(reply=result.text.strip(), latency_ms=result.latency_ms)
