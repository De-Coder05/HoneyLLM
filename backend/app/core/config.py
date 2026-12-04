from __future__ import annotations

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Honey-LLM Gateway"
    environment: str = Field(default="development")
    log_level: str = Field(default="INFO")

    ollama_base_url: str = Field(default="http://localhost:11434")

    sieve_model: str = Field(default="llama-guard3:latest")
    rag_model: str = Field(default="llama3:latest")
    decoy_model: str = Field(default="llama3:latest")
    ollama_timeout_s: float = Field(default=30.0)

    decoy_service_url: str = Field(default="")
    decoy_service_timeout_s: float = Field(default=60.0)

    ollama_keep_alive: str = Field(default="10m")

    sieve_history_turns: int = Field(default=6)

    use_fast_path: bool = Field(default=True)
    fast_path_model_path: str = Field(default="ml/models/fast_path.joblib")
    fast_path_safe_threshold: float = Field(default=0.25)

    fast_path_attack_threshold: float = Field(default=0.70)

    sieve_threshold: float = Field(default=0.5)
    sieve_borderline_low: float = Field(default=0.4)
    sieve_borderline_high: float = Field(default=0.6)

    guardrails_rails_dir: str = Field(default="guardrails/rails")

    guardrail_require_review: bool = Field(default=False)
    guardrails_pending_dir: str = Field(default="guardrails/pending")

    guardrail_match_threshold: float = Field(default=0.45)
    use_guardrails: bool = Field(default=True)
    embedding_model: str = Field(default="all-minilm:latest")

    forensic_log_path: str = Field(default="forensic_log.jsonl")

    admin_token: str = Field(default="honeyllm-demo-admin")

    cors_origins: str = Field(default="http://localhost:3000")

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

@lru_cache
def get_settings() -> Settings:
    return Settings()
