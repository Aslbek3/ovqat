#!/usr/bin/env bash
# VPS'da qayta ishga tushirish:  ./deploy.sh        (webhook'ni o'rnatmaslik uchun: ./deploy.sh --no-webhook)
# Bajaradi: git pull → bazaning zaxira nusxasi → npm ci → migratsiya + seed → build → PM2 → webhook.
#
# Node: tizimning standart Node'iga (v12) TEGILMAYDI. Faqat shu skript ichida nvm'dagi Node 22 ishlatiladi
# (NODE_BIN o'zgaruvchisi bilan boshqa yo'l berish mumkin).
set -euo pipefail
cd "$(dirname "$0")"

APP_NAME="ovqat-tanla"
KEEP_BACKUPS=14
NODE_BIN="${NODE_BIN:-/root/.nvm/versions/node/v22.23.1/bin/node}"

say() { printf '\n\033[1;32m▶ %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m⚠ %s\033[0m\n' "$*"; }
die() { printf '\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

# --- Node 22 (faqat shu jarayon uchun PATH'ga qo'shiladi) ---
[ -x "$NODE_BIN" ] || die "Node topilmadi: $NODE_BIN (nvm install 22 yoki NODE_BIN bering)"
export PATH="$(dirname "$NODE_BIN"):$PATH"
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
NODE_MINOR=$(node -p 'process.versions.node.split(".")[1]')
if [ "$NODE_MAJOR" -lt 20 ] || { [ "$NODE_MAJOR" -eq 20 ] && [ "$NODE_MINOR" -lt 9 ]; }; then
  die "Node $(node -v) juda eski — Next.js 16 uchun 20.9+ (tavsiya: 22 LTS) kerak"
fi
echo "Node: $(node -v) ($NODE_BIN), npm: $(npm -v)"
command -v pm2 >/dev/null || die "PM2 o'rnatilmagan"

# --- .env ---
[ -f .env ] || die ".env yo'q — cp .env.example .env va qiymatlarni to'ldiring"
for v in DATABASE_URL BOT_USERNAME WEBHOOK_SECRET APP_URL; do
  grep -Eq "^${v}=.+" .env || die "$v .env'da to'ldirilmagan"
done
HAS_TOKEN=1
for v in BOT_TOKEN SUPERADMIN_TELEGRAM_ID; do
  grep -Eq "^${v}=.+" .env || { warn "$v hali to'ldirilmagan — ilova ishlaydi, lekin Telegram'dan kirish va bot ishlamaydi"; [ "$v" = BOT_TOKEN ] && HAS_TOKEN=0; }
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

say "Migratsiya va seed (mavjud katalog qayta yozilmaydi)"
npx prisma migrate deploy
npm run db:seed

say "Build"
npm run build

say "PM2: $APP_NAME"
pm2 startOrReload ecosystem.config.js --update-env
pm2 save >/dev/null

if [ "${1:-}" != "--no-webhook" ] && [ "$HAS_TOKEN" = 1 ]; then
  say "Telegram webhook va menyu tugmasi"
  node --env-file=.env scripts/set-webhook.mjs
elif [ "$HAS_TOKEN" = 0 ]; then
  warn "BOT_TOKEN yo'q — webhook o'rnatilmadi. .env ni to'ldirib: pm2 restart $APP_NAME && npm run webhook"
fi

say "Tayyor ✅"
pm2 status "$APP_NAME" || true