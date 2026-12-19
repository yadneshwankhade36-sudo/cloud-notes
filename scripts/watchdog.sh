#!/usr/bin/env bash
# Auto-recovery watchdog for the self-hosted stack (Android kills background
# processes, so this loop quietly restarts anything that dies):
#   PostgreSQL -> Next.js app -> Cloudflare quick tunnel
# Current public URL is always written to PUBLIC_URL.txt in the project root.
# Start detached:  setsid nohup bash scripts/watchdog.sh > watchdog.out 2>&1 &
set -uo pipefail

DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$DIR"

log() { echo "[$(date '+%F %T')] $*" >> watchdog.log; }

latest_tunnel_url() {
  grep -Eo 'https://[a-z0-9-]+\.trycloudflare\.com' tunnel.log 2>/dev/null | tail -1
}

start_tunnel() {
  nohup proot-distro login ubuntu --no-kill-on-exit --bind "$DIR:/root/cloud-notes" -- bash -c \
    'cd /root/cloud-notes; [ -x /tmp/cloudflared ] || curl -fsSL -o /tmp/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64; chmod +x /tmp/cloudflared; setsid nohup /tmp/cloudflared tunnel --url http://localhost:3000 > tunnel.log 2>&1 < /dev/null & echo tunnel-started' \
    >> watchdog.log 2>&1 &
  last_tunnel_start=$(date +%s)
}

kill_tunnels() {
  proot-distro login ubuntu -- bash -c 'pkill -9 -x cloudflared 2>/dev/null || true' >/dev/null 2>&1 || true
}

log "watchdog started (pid $$)"
tunnel_fails=0
tunnel_was_ok=0
last_tunnel_start=0

while true; do
  # 1) PostgreSQL
  if ! pg_isready -h 127.0.0.1 -p 5432 >/dev/null 2>&1; then
    log "PostgreSQL down -> restarting"
    bash scripts/local-postgres.sh start >> watchdog.log 2>&1 || true
  fi

  # 2) Next.js app
  if ! curl -fs -o /dev/null --max-time 8 http://localhost:3000/login 2>/dev/null; then
    log "App down -> restarting"
    setsid nohup ./node_modules/.bin/next start -p 3000 > server.log 2>&1 < /dev/null &
    sleep 8
  fi

  # 3) Cloudflare tunnel (health = public URL answers; proot hides processes)
  now=$(date +%s)
  URL="$(latest_tunnel_url || true)"
  if [ -n "${URL:-}" ]; then
    printf '%s\n' "$URL" > PUBLIC_URL.txt
    if curl -fs -o /dev/null --max-time 15 "$URL/login" 2>/dev/null; then
      tunnel_was_ok=1
      tunnel_fails=0
    else
      tunnel_fails=$((tunnel_fails + 1))
      if [ "$tunnel_was_ok" -eq 0 ] && [ $((now - last_tunnel_start)) -gt 90 ]; then
        log "Tunnel not answering -> starting"
        start_tunnel
        sleep 20
      elif [ "$tunnel_was_ok" -eq 1 ] && [ "$tunnel_fails" -ge 3 ]; then
        log "Tunnel unresponsive 3x -> restarting"
        kill_tunnels
        start_tunnel
        tunnel_fails=0
        tunnel_was_ok=0
        sleep 20
      fi
    fi
  elif [ $((now - last_tunnel_start)) -gt 90 ]; then
    log "No tunnel URL yet -> starting"
    start_tunnel
    sleep 20
  fi

  URL="$(latest_tunnel_url || true)"
  [ -n "${URL:-}" ] && printf '%s\n' "$URL" > PUBLIC_URL.txt

  sleep 60
done
