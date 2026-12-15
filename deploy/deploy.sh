#!/usr/bin/env bash
# Update the website on the server: pull, install, build, restart.
#   cd /var/www/abc-web && bash deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env.local ] && [ ! -f .env.production.local ]; then
  echo "✗ .env.production.local নেই। deploy/env.production.example কপি করে মানগুলো দিন।" >&2
  exit 1
fi

if [ -d .git ]; then
  git pull --ff-only
fi

npm ci --no-audit --no-fund
npm run build

if pm2 describe abcquestion-web > /dev/null 2>&1; then
  pm2 reload abcquestion-web --update-env
else
  pm2 start ecosystem.config.cjs
  pm2 save
fi

echo "✓ Website updated: $(date)"
