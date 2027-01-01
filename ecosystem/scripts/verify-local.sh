#!/usr/bin/env bash
set -euo pipefail
set -a; source .env.local; set +a
node scripts/seed.mjs
npm run start >test-server.log 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  if curl -fsS "$TECHGNOMO_SITE_ORIGIN/en" >/dev/null 2>&1; then break; fi
  sleep 1
done
node tests/integration.mjs

node scripts/export-visual.mjs
