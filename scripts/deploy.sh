#!/usr/bin/env bash
# Deploys the built worker to Cloudflare Workers.
# Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in the environment.
set -euo pipefail

cd "$(dirname "$0")/.."

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] || [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  echo "Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID first." >&2
  exit 1
fi

node scripts/build.mjs
printf '{"main_module":"worker.js","compatibility_date":"2026-01-01"}' > dist/metadata.json

curl -sS --fail-with-body -X PUT \
  "https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/workers/scripts/baqtek" \
  -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
  -F "metadata=@dist/metadata.json;type=application/json" \
  -F "worker.js=@dist/worker.js;type=application/javascript+module;filename=worker.js" \
  -F "assets.js=@dist/assets.js;type=application/javascript+module;filename=assets.js" \
  -F "fonts.js=@dist/fonts.js;type=application/javascript+module;filename=fonts.js" \
  | head -c 400
echo
echo "Deployed: https://baqtek.${CLOUDFLARE_ACCOUNT_SUBDOMAIN:-fkdc60}.workers.dev"
