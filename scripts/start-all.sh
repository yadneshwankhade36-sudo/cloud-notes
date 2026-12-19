#!/usr/bin/env bash
# One-command recovery for the self-hosted stack on Android/Termux:
# PostgreSQL -> Next.js app -> Cloudflare quick tunnel (prints the public URL).
# Run from the project folder:  bash scripts/start-all.sh
set -uo pipefail

DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$DIR"

echo "==> PostgreSQL"
bash scripts/local-postgres.sh start || true

echo "==> Next.js app (native Termux node)"
setsid nohup ./node_modules/.bin/next start -p 3000 > server.log 2>&1 < /dev/null &
sleep 5
curl -s -o /dev/null -w "local app: %{http_code}\n" --max-time 10 http://localhost:3000/login || \
  echo "App did not come up — check server.log (node_modules must be the native install: pnpm install)"

echo "==> Cloudflare Tunnel (in proot Ubuntu; downloads cloudflared if needed)"
# Launched detached; the quick-tunnel URL is random per run and written to tunnel.log.
nohup proot-distro login ubuntu --no-kill-on-exit --bind "$DIR:/root/cloud-notes" -- bash -c \
  'cd /root/cloud-notes; [ -x /tmp/cloudflared ] || curl -fsSL -o /tmp/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64; chmod +x /tmp/cloudflared; setsid nohup /tmp/cloudflared tunnel --url http://localhost:3000 > tunnel.log 2>&1 < /dev/null & echo started' \
  > tunnel-launch.log 2>&1 &

echo "Waiting for tunnel URL..."
for _ in $(seq 1 30); do
  URL="$(grep -Eo 'https://[a-z0-9-]+\.trycloudflare\.com' tunnel.log 2>/dev/null | tail -1 || true)"
  if [ -n "$URL" ]; then
    echo "PUBLIC URL: $URL"
    curl -s -o /dev/null -w "tunnel check: %{http_code}\n" --max-time 20 "$URL/login" || true
    exit 0
  fi
  sleep 3
done
echo "Tunnel URL not found yet — check tunnel.log"
