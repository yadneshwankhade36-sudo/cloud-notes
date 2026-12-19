#!/usr/bin/env bash
# Local PostgreSQL without Docker (e.g. Android/Termux where Docker is unavailable).
# On a normal machine prefer: docker compose up -d db
#
# Usage:
#   bash scripts/local-postgres.sh start   # init (once) + start + create db
#   bash scripts/local-postgres.sh stop
#   bash scripts/local-postgres.sh status
set -euo pipefail

DIR="$(cd "$(dirname "$0")/.." && pwd)"
PGDATA="${PGDATA:-$DIR/.pgdata}"
PORT="${PGPORT:-5432}"
DB_NAME="${PGDATABASE:-cloud_notes}"
SOCKET_DIR="${TMPDIR:-/tmp}"
LOG_FILE="$DIR/pg.log"

start_server() {
  if ! command -v initdb >/dev/null 2>&1; then
    echo "PostgreSQL binaries not found."
    echo "Termux/Android: pkg install postgresql"
    echo "Debian/Ubuntu:  sudo apt install postgresql"
    echo "Or use Docker:  docker compose up -d db"
    exit 1
  fi

  if [ ! -s "$PGDATA/PG_VERSION" ]; then
    echo "Initialising PostgreSQL cluster in $PGDATA ..."
    initdb -D "$PGDATA" -U postgres --auth=trust -E UTF8 >/dev/null
  fi

  if pg_ctl -D "$PGDATA" status >/dev/null 2>&1; then
    echo "PostgreSQL already running."
  else
    pg_ctl -D "$PGDATA" -l "$LOG_FILE" \
      -o "-p $PORT -h 127.0.0.1 -k $SOCKET_DIR" start >/dev/null
    echo "PostgreSQL started on 127.0.0.1:$PORT (log: $LOG_FILE)"
  fi

  # Create the app database if it does not exist yet.
  exists="$(psql -h 127.0.0.1 -p "$PORT" -U postgres -d postgres -tAc \
    "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" 2>/dev/null || true)"
  if [ "$exists" != "1" ]; then
    createdb -h 127.0.0.1 -p "$PORT" -U postgres "$DB_NAME"
    echo "Created database '$DB_NAME'."
  fi

  echo "DATABASE_URL=postgresql://postgres@localhost:$PORT/$DB_NAME?schema=public"
}

case "${1:-start}" in
  start)
    start_server
    ;;
  stop)
    pg_ctl -D "$PGDATA" stop
    ;;
  status)
    pg_ctl -D "$PGDATA" status
    pg_isready -h 127.0.0.1 -p "$PORT"
    ;;
  *)
    echo "Usage: $0 {start|stop|status}"
    exit 1
    ;;
esac
