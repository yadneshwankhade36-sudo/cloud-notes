#!/usr/bin/env bash
# Starts `vercel login` (device flow) in the container and prints the URL/code.
export PATH=/root/tools/node/bin:$PATH
cd /root/cloud-notes
pkill -f "vercel@latest login" 2>/dev/null || true
sleep 1
setsid nohup npx -y vercel@latest login > vercel-login.log 2>&1 < /dev/null &
echo "LOGIN-PID $!"
for _ in $(seq 1 20); do
  if grep -q "user_code" vercel-login.log 2>/dev/null; then
    grep -E "Visit" vercel-login.log | tail -1
    exit 0
  fi
  sleep 3
done
echo "code not ready yet; see vercel-login.log"
