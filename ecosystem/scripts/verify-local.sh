#!/usr/bin/env bash
set -euo pipefail
set -a; source .env.local; set +a
node scripts/seed.mjs
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3000 >test-server.log 2>&1 &
SERVER_PID=$!
STAGE_PID=
trap 'kill "$SERVER_PID" 2>/dev/null || true; if [ -n "$STAGE_PID" ]; then kill "$STAGE_PID" 2>/dev/null || true; fi' EXIT
for _ in $(seq 1 60); do
  if curl -fsS "$TECHGNOMO_SITE_ORIGIN/en" >/dev/null 2>&1; then break; fi
  sleep 1
done
node tests/integration.mjs
# Export only when explicitly requested, to preserve the approved visual review.
if [ "${TECHGNOMO_EXPORT_VISUAL:-0}" = 1 ]; then node scripts/export-visual.mjs; fi
export TECHGNOMO_STAGING_LOCK=1 TECHGNOMO_SITE_ORIGIN=http://127.0.0.1:3001
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3001 >staging-server.log 2>&1 &
STAGE_PID=$!
for _ in $(seq 1 60); do
  if curl -fsS "$TECHGNOMO_SITE_ORIGIN/admin/login" >/dev/null 2>&1; then break; fi
  sleep 1
done
node tests/staging.mjs
