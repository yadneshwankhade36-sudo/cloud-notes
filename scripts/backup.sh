#!/usr/bin/env bash
# Backup the Cloud Notes PostgreSQL database to ./backups (keeps 14 days).
# Works against the local native cluster as well as Docker/hosted Postgres
# (set PGHOST/PGPORT/PGUSER/PGDATABASE/PGPASSWORD accordingly).
#
# Restore:  psql -h localhost -U postgres -d cloud_notes < backups/<file>.sql
set -euo pipefail

DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${BACKUP_DIR:-$DIR/backups}"
mkdir -p "$OUT"

STAMP="$(date +%Y%m%d_%H%M%S)"
FILE="$OUT/cloud_notes_$STAMP.sql"

pg_dump \
  -h "${PGHOST:-127.0.0.1}" \
  -p "${PGPORT:-5432}" \
  -U "${PGUSER:-postgres}" \
  -d "${PGDATABASE:-cloud_notes}" \
  -f "$FILE"

echo "Backup written: $FILE ($(du -h "$FILE" | cut -f1))"

# Prune backups older than 14 days.
find "$OUT" -name "cloud_notes_*.sql" -mtime +14 -delete
