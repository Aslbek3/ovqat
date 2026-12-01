#!/usr/bin/env bash
# VPS'da qayta ishga tushirish:  ./deploy.sh        (webhook'ni o'rnatmaslik uchun: ./deploy.sh --no-webhook)
# Bajaradi: git pull → bazaning zaxira nusxasi → npm ci → migratsiya + seed → build → PM2 → webhook.
set -euo pipefail
cd "$(dirname "$0")"

APP_NAME="ovqat-tanla"
KEEP_BACKUPS=14

say() { printf '\n\033[1;32m▶ %s\033[0m\n' "$*"; }
die() { printf '\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

# --- Tekshiruvlar ---
command -v node >/dev/null || die "Node.js o'rnatilmagan"
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
NODE_MINOR=$(node -p 'process.versions.node.split(".")[1]')
if [ "$NODE_MAJOR" -lt 20 ] || { [ "$NODE_MAJOR" -eq 20 ] && [ "$NODE_MINOR" -lt 9 ]; }; then
  die "Node.js $(node -v) juda eski — Next.js 16 uchun 20.9+ (tavsiya: 22 LTS) kerak"
fi
command -v pm2 >/dev/null || die "PM2 o'rnatilmagan (npm i -g pm2)"
[ -f .env ] || die ".env yo'q — cp .env.example .env va qiymatlarni to'ldiring"
for v in DATABASE_URL BOT_TOKEN BOT_USERNAME SUPERADMIN_TELEGRAM_ID WEBHOOK_SECRET APP_URL; do
  grep -Eq "^${v}=.+" .env || die "$v .env'da to'ldirilmagan"
done

# --- Kod ---
if [ -d .git ]; then
  say "Kodni yangilash (git pull)"
  git pull --ff-only
fi

# --- Bazaning zaxira nusxasi (migratsiyadan OLDIN) ---
DB_FILE="prisma/$(sed -nE 's/^DATABASE_URL="?file:\.\/([^"]+)"?$/\1/p' .env | head -n1)"
if [ -f "$DB_FILE" ]; then
  say "Zaxira nusxa: $DB_FILE"
  mkdir -p backups
  cp "$DB_FILE" "backups/$(basename "$DB_FILE" .db)-$(date +%F-%H%M%S).db"
  ls -1t backups/*.db 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm -f
fi

say "Paketlarni o'rnatish"
npm ci

say "Migratsiya va seed"
npx prisma migrate deploy
npm run db:seed

say "Build"
npm run build

say "PM2: $APP_NAME"
pm2 startOrReload ecosystem.config.js --update-env
pm2 save >/dev/null

if [ "${1:-}" != "--no-webhook" ]; then
  say "Telegram webhook va menyu tugmasi"
  node --env-file=.env scripts/set-webhook.mjs
fi

say "Tayyor ✅"
pm2 status "$APP_NAME" || true