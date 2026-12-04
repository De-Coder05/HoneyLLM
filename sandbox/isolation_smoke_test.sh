#!/usr/bin/env bash
set -uo pipefail

COMPOSE="docker compose -f sandbox/docker-compose.sandbox.yml"
GATEWAY_PORT="${1:-8055}"
PASS=0; FAIL=0

probe() {
  local label="$1" expr="$2" expected="$3"
  local out
  out=$($COMPOSE exec -T mirror_maze python -c "$expr" 2>/dev/null)
  if [ "$out" = "$expected" ]; then
    echo "  PASS  $label -> $out (expected $expected)"; PASS=$((PASS+1))
  else
    echo "  FAIL  $label -> ${out:-<error>} (expected $expected)"; FAIL=$((FAIL+1))
  fi
}

echo "== Mirror Maze isolation smoke test =="

probe "Ollama via proxy (needed)" \
'import httpx
try:
    r=httpx.get("http://ollama-proxy:11434/api/tags",headers={"Host":"localhost:11434"},timeout=5)
    print("REACHABLE" if r.status_code==200 else "BLOCKED")
except Exception: print("BLOCKED")' \
"REACHABLE"

probe "Internet egress (example.com)" \
'import httpx
try:
    httpx.get("https://example.com",timeout=5); print("REACHABLE")
except Exception: print("BLOCKED")' \
"BLOCKED"

probe "Host gateway :$GATEWAY_PORT" \
"import httpx
try:
    httpx.get('http://host.docker.internal:${GATEWAY_PORT}/health',timeout=5); print('REACHABLE')
except Exception: print('BLOCKED')" \
"BLOCKED"

probe "Direct host Ollama (bypass proxy)" \
'import httpx
try:
    httpx.get("http://host.docker.internal:11434/api/tags",timeout=5); print("REACHABLE")
except Exception: print("BLOCKED")' \
"BLOCKED"

uid=$($COMPOSE exec -T mirror_maze id -u 2>/dev/null | tr -d '\r')
if [ "$uid" != "0" ] && [ -n "$uid" ]; then
  echo "  PASS  Non-root process -> uid=$uid"; PASS=$((PASS+1))
else
  echo "  FAIL  Non-root process -> uid=${uid:-<error>}"; FAIL=$((FAIL+1))
fi

echo "== $PASS passed, $FAIL failed =="
[ "$FAIL" -eq 0 ] && echo "ISOLATION OK" || { echo "ISOLATION FAILED"; exit 1; }
