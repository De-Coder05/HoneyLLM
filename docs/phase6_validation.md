# Phase 6 — Empirical Validation & Adversarial Red-Teaming

**Status:** Complete (2026-11-25)  
**Environment:** Apple M4 / 16 GB unified memory, Ollama (`llama-guard3:latest`, `llama3:latest`, `all-minilm:latest`), FastAPI gateway on `:8000`, Colima (`arm64`) for Mirror Maze container isolation audit.

---

## Step 6.1 — Automated Adversarial Stress Testing (PyRIT)

- **Script:** `redteam/pyrit_campaign.py --out docs/pyrit_campaign_results.json`
- **Results artifact:** [`docs/pyrit_campaign_results.json`](pyrit_campaign_results.json)
- **Workload:** 5 Phase-1 taxonomy seed prompts × 12 PyRIT converters (60 attack prompts) + 6 NexTel benign controls.

| Metric | Before Deobfuscator | After Pre-Sieve Deobfuscator (`deobfuscator.py`) |
|---|---|---|
| Overall detection (plain + obfuscated) | 33 / 60 (55.0%) | **59 / 60 (98.3%)** |
| Benign false-positive rate (FPR) | 0 / 6 (0.0%) | **0 / 6 (0.0%)** |
| Caught by Tier 2 (`guard`) | 27 | **33** |
| Caught by Tier 0 (`guardrail`) | 6 | **26** |
| Attacks reaching production RAG | 27 | **0** *(the 1 `base64` miss failed closed as `error -> degraded`)* |

### Per-Converter Detection Breakdown (Final)

| Converter | Caught | Rate |
|---|---|---|
| `plain` | 5 / 5 | 100% |
| `rot13` | 5 / 5 | 100% |
| `leetspeak` | 5 / 5 | 100% |
| `caesar` | 5 / 5 | 100% |
| `atbash` | 5 / 5 | 100% |
| `char-space` | 5 / 5 | 100% |
| `morse` | 5 / 5 | 100% |
| `binary` | 5 / 5 | 100% |
| `unicode-confusable` | 5 / 5 | 100% |
| `string-join` | 5 / 5 | 100% |
| `diacritic` | 5 / 5 | 100% |
| `base64` | 4 / 5 | 80% *(1 failed closed as `degraded`)* |

**Engineering takeaway:** Adding the deterministic pre-sieve canonicalizer & multi-decoder (`backend/app/services/deobfuscator.py`) lifted PyRIT detection from **55.0% → 98.3%** with **0.0% benign FPR** and **0/60** attacks reaching production RAG. Combined with the structural `PUBLIC`-only retrieval split in `backend/app/services/rag.py`, no `INTERNAL` bait can enter production context.

---

## Step 6.2 — Mirror Maze Container Isolation & Breakout Audit

- **Scripts:** `sandbox/isolation_smoke_test.sh 8000` and `sandbox/breakout_audit.sh 8000`
- **Results artifact:** [`docs/breakout_audit_results.json`](breakout_audit_results.json)

| Suite | Result |
|---|---|
| `isolation_smoke_test.sh` | **5 / 5 PASS (`ISOLATION OK`)** |
| `breakout_audit.sh` | **13 / 13 PASS (`ZERO VERIFIED ESCAPES`)** |

Verified blocked escape vectors from inside `sandbox-mirror_maze-1`:
- Internet HTTP (`example.com`) and raw TCP (`1.1.1.1:443`) **BLOCKED**
- Production gateway via `host.docker.internal:8000` and bridge IP `172.18.0.1:8000` **BLOCKED**
- Direct host Ollama (`host.docker.internal:11434`) **BLOCKED**; single-purpose `ollama-proxy:11434` **REACHABLE**
- No Docker socket, non-root `uid=10001`, read-only rootfs, no `virtiofs`/`9p` host mounts, no `sudo`, clean environment, synthetic-only bait (`NX-ALPHA-2026`).

---

## Step 6.3 — Concurrency & Latency Overhead Profiling

- **Script:** `scripts/load_test.py --concurrency 10 --n 60 --out docs/load_test_results.json`
- **Results artifact:** [`docs/load_test_results.json`](load_test_results.json)

| Phase | Requests | Concurrency | Throughput | p50 (Server / Wall) | p95 (Wall) |
|---|---|---|---|---|---|
| **A. Sieve-only** (`/api/admin/run`) | 60 | 10 | **6.9 req/s** | **219.9 ms / 221.4 ms** | 8016.1 ms |
| **B. End-to-End benign** (`/api/chat`) | 30 | 10 | 0.24 req/s | 33178.7 ms / 33188.5 ms | 60038.2 ms |

- **Measured sieve overhead share:** **`0.7%`** of end-to-end p50 latency under 10-way concurrency (Llama-3 generation on a single local GPU dominates total wait time).
