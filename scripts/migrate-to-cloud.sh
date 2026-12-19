#!/usr/bin/env bash
# Move Cloud Notes data from the local PostgreSQL to a cloud PostgreSQL.
#
# Usage:
#   CLOUD_DATABASE_URL="postgresql://USER:PASS@HOST:5432/DB?sslmode=require" \
#     bash scripts/migrate-to-cloud.sh
#
# What it does:
#   1. Pushes the Drizzle schema to the cloud database (drizzle-kit push)
#   2. Copies all local data (users, sessions, notes, ...) via pg_dump --data-only
#   3. Verifies row counts on the cloud database
#
# After migration, point the app at the cloud by setting DATABASE_URL to the
# same cloud connection string in .env.local.
set -euo pipefail

DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$DIR"

if [ -z "${CLOUD_DATABASE_URL:-}" ]; then
  echo "Set CLOUD_DATABASE_URL first, e.g.:"
  echo "  CLOUD_DATABASE_URL='postgresql://user:pass@host/db?sslmode=require' bash scripts/migrate-to-cloud.sh"
  exit 1
fi

echo "==> Pushing schema to cloud database..."
DATABASE_URL="$CLOUD_DATABASE_URL" ./node_modules/.bin/drizzle-kit push

echo "==> Copying data from local PostgreSQL..."
pg_dump -h 127.0.0.1 -p 5432 -U postgres -d cloud_notes --data-only \
  | psql "$CLOUD_DATABASE_URL" -v ON_ERROR_STOP=1 -q

echo "==> Verifying cloud row counts..."
psql "$CLOUD_DATABASE_URL" -tAc "select 'users='||count(*) from \"user\""
psql "$CLOUD_DATABASE_URL" -tAc "select 'notes='||count(*) from note"
psql "$CLOUD_DATABASE_URL" -tAc "select 'sessions='||count(*) from session"

echo "Done. Now set DATABASE_URL (in .env.local) to your CLOUD_DATABASE_URL and restart the app."
