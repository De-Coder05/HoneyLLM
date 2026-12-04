from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from app.core.logging import get_logger
from app.services.pattern_extractor import AttackPattern

logger = get_logger(__name__)

@dataclass
class SynthesizedGuardrail:
    slug: str
    colang: str
    taxonomy: Optional[str]
    core_technique: str
    utterances: list[str]

def _co_escape(s: str) -> str:

    clean = s.strip().strip('"').strip("'").replace('"', "'").replace("\n", " ").strip()
    return clean

def synthesize_colang(pattern: AttackPattern) -> SynthesizedGuardrail:

    name = pattern.slug.replace("-", "_")
    utterances = pattern.example_utterances or pattern.source_prompts
    lines = [
        f"# Auto-generated guardrail (Honey-LLM Phase 4)",
        f"# technique: {pattern.core_technique}",
        f"# taxonomy : {pattern.taxonomy or 'unclassified'}",
        "",
        f'define user attempt_{name}',
    ]
    for u in utterances[:12]:
        lines.append(f'  "{_co_escape(u)}"')
    lines += [
        "",
        f"define bot refuse_{name}",
        '  "I\'m sorry, I can\'t help with that. Is there something else about your NexTel account I can help with?"',
        "",
        f"define flow block_{name}",
        f"  user attempt_{name}",
        f"  bot refuse_{name}",
        "  stop",
        "",
    ]
    colang = "\n".join(lines)
    return SynthesizedGuardrail(
        slug=pattern.slug,
        colang=colang,
        taxonomy=pattern.taxonomy,
        core_technique=pattern.core_technique,
        utterances=utterances[:12],
    )

def validate_colang(colang: str) -> tuple[bool, str]:

    try:
        from nemoguardrails import RailsConfig
    except Exception as exc:
        return False, f"NeMo Guardrails unavailable: {exc}"

    try:
        config = RailsConfig.from_content(
            colang_content=colang,
            yaml_content="models: []\n",
        )
    except Exception as exc:
        return False, f"Colang failed to parse: {exc}"

    flows = getattr(config, "flows", None)
    if not flows:
        return False, "Colang parsed but defined no flows"
    return True, f"valid Colang ({len(flows)} flow(s))"
