#!/usr/bin/env bash
# SQLite bazasining kunlik zaxira nusxasi (cron). Oxirgi 7 nusxa saqlanadi.
#   cron:  30 3 * * * /root/projects/ovqat-tanla/scripts/backup-db.sh >> /root/backups/ovqat-tanla/backup.log 2>&1
# Yo'llarni o'zgartirish: BACKUP_DIR=/boshqa/papka ./backup-db.sh
set -euo pipefail
cd "$(dirname "$0")/.."

KEEP=7
BACKUP_DIR="${BACKUP_DIR:-/root/backups/ovqat-tanla}"
DB_FILE="prisma/$(sed -nE 's/^DATABASE_URL="?file:\.\/([^"]+)"?$/\1/p' .env | head -n1)"
[ -f "$DB_FILE" ] || { echo "$(date -Is) ✗ baza topilmadi: $DB_FILE" >&2; exit 1; }

mkdir -p "$BACKUP_DIR"
OUT="$BACKUP_DIR/ovqat-$(date +%F).db"
# .backup — bazaga yozilayotgan paytda ham izchil nusxa oladi (oddiy cp'dan xavfsizroq)
sqlite3 "$DB_FILE" ".backup '$OUT'"
sqlite3 "$OUT" "PRAGMA integrity_check;" | grep -qx ok || { echo "$(date -Is) ✗ nusxa buzuq: $OUT" >&2; exit 1; }

# Faqat oxirgi KEEP ta nusxa qoladi
ls -1t "$BACKUP_DIR"/ovqat-*.db | tail -n +$((KEEP + 1)) | xargs -r rm -f
echo "$(date -Is) ✓ $OUT ($(du -h "$OUT" | cut -f1)); jami: $(ls -1 "$BACKUP_DIR"/ovqat-*.db | wc -l) ta"