#!/usr/bin/env bash
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
BACKUP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/backups"
mkdir -p "$BACKUP_DIR"

TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
OUT_FILE="$BACKUP_DIR/schoolos_public_${TIMESTAMP}.sql.gz"

echo "Creating compressed logical backup -> $OUT_FILE"
pg_dump "$DB_URL" --schema=public --no-owner --no-privileges | gzip > "$OUT_FILE"
echo "Backup complete: $OUT_FILE"
