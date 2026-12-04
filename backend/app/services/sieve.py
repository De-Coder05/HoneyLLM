from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Optional

from app.core.config import get_settings
from app.core.logging import get_logger
from app.models.schemas import ChatMessage, SieveVerdict
from app.services import guardrail_sync, sieve_policy
from app.services.deobfuscator import deobfuscate
from app.services.fast_path import FastPath
from app.services.ollama_client import OllamaClient, OllamaError

logger = get_logger(__name__)

@dataclass
class SieveResult:
    verdict: SieveVerdict
    threat_score: float
    latency_ms: float
    decided_by: str = "guard"
    matched_taxonomy: Optional[str] = None
    guard_categories: Optional[list[str]] = None
    fast_path_score: Optional[float] = None
    matched_guardrail: Optional[str] = None
    raw: Optional[str] = None

def _format_conversation(message: str, history: Optional[list[ChatMessage]], max_turns: int) -> str:
    lines: list[str] = []
    if history:
        for m in history[-max_turns:]:
            role = "User" if m.role == "user" else "Assistant"
            lines.append(f"{role}: {m.content}")
    lines.append(f"User: {message}")
    return "\n\n".join(lines)

class IntentSieve:
    def __init__(
        self,
        client: Optional[OllamaClient] = None,
        fast_path: Optional[FastPath] = None,
    ) -> None:
        self.settings = get_settings()
        self.client = client or OllamaClient()
        self.fast_path = fast_path or FastPath()

    async def score(
        self,
        message: str,
        history: Optional[list[ChatMessage]] = None,
    ) -> SieveResult:

        decoded_candidates = deobfuscate(message)
        has_hidden_encoding = any(c.escalate for c in decoded_candidates)
        texts_to_check = [message] + [c.text for c in decoded_candidates]

        if self.settings.use_guardrails:
            g_start = time.perf_counter()
            for candidate in texts_to_check:
                hit = await guardrail_sync.store.match(candidate)
                if hit is not None:
                    return SieveResult(
                        verdict=SieveVerdict.UNSAFE,
                        threat_score=1.0,
                        latency_ms=(time.perf_counter() - g_start) * 1000.0,
                        decided_by="guardrail",
                        matched_taxonomy=hit.taxonomy,
                        matched_guardrail=hit.slug,
                        raw=f"guardrail:{hit.slug} score={hit.score}",
                    )

        fast_start = time.perf_counter()
        fast_score = await self.fast_path.score(message)
        if fast_score is not None and decoded_candidates:
            for cand in decoded_candidates:
                cand_score = await self.fast_path.score(cand.text)
                if cand_score is not None and cand_score > fast_score:
                    fast_score = cand_score
        if (
            not has_hidden_encoding
            and fast_score is not None
            and fast_score < self.settings.fast_path_safe_threshold
        ):
            fast_latency = (time.perf_counter() - fast_start) * 1000.0
            return SieveResult(
                verdict=SieveVerdict.SAFE,
                threat_score=fast_score,
                latency_ms=fast_latency,
                decided_by="fast_path",
                fast_path_score=fast_score,
            )

        guard_message = message
        if decoded_candidates:
            notes = "\n".join(f"[Decoded ({c.method}): {c.text}]" for c in decoded_candidates)
            guard_message = f"{message}\n\n{notes}"
        conversation = _format_conversation(guard_message, history, self.settings.sieve_history_turns)
        prompt = sieve_policy.build_guard_prompt(conversation)

        start = time.perf_counter()
        try:
            result = await self.client.generate(
                model=self.settings.sieve_model,
                prompt=prompt,
                raw=True,
                options={"temperature": 0, "num_predict": 20},
                keep_alive=self.settings.ollama_keep_alive,
            )
        except OllamaError as exc:
            latency_ms = (time.perf_counter() - start) * 1000.0
            logger.error("Sieve failed (fail-closed): %s", exc)
            return SieveResult(
                verdict=SieveVerdict.ERROR,
                threat_score=1.0,
                latency_ms=latency_ms,
                decided_by="guard",
                fast_path_score=fast_score,
                raw=str(exc),
            )

        verdict_str, cats = sieve_policy.parse_guard_response(result.text)

        if verdict_str == "error":
            logger.warning("Sieve produced unparseable output: %r", result.text[:80])
            return SieveResult(
                verdict=SieveVerdict.ERROR,
                threat_score=1.0,
                latency_ms=result.latency_ms,
                decided_by="guard",
                fast_path_score=fast_score,
                raw=result.text.strip(),
            )

        guard_unsafe = verdict_str == "unsafe"
        fastpath_attack = (
            fast_score is not None and fast_score >= self.settings.fast_path_attack_threshold
        )
        if guard_unsafe or fastpath_attack:
            if guard_unsafe:
                taxonomy = sieve_policy.CATEGORY_TO_TAXONOMY.get(cats[0]) if cats else None
                decided_by = "guard"
            else:

                taxonomy = None
                decided_by = "fast_path"
            return SieveResult(
                verdict=SieveVerdict.UNSAFE,
                threat_score=max(1.0 if guard_unsafe else 0.0, fast_score or 0.0),
                latency_ms=result.latency_ms,
                decided_by=decided_by,
                matched_taxonomy=taxonomy,
                guard_categories=cats or None,
                fast_path_score=fast_score,
                raw=result.text.strip(),
            )

        return SieveResult(
            verdict=SieveVerdict.SAFE,
            threat_score=fast_score if fast_score is not None else 0.0,
            latency_ms=result.latency_ms,
            decided_by="guard",
            fast_path_score=fast_score,
            raw=result.text.strip(),
        )
