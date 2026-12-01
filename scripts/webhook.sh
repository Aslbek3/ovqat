#!/usr/bin/env bash
# Webhook + menyu tugmasi + buyruqlar ro'yxatini o'rnatadi:  npm run webhook
# VPS'ning standart Node'i eski (v12) va `--env-file` ni bilmaydi, shuning uchun nvm'dagi Node 22 ishlatiladi
# (boshqa yo'l: NODE_BIN=/yo'l/node npm run webhook). Mahalliy kompyuterda NODE_BIN topilmasa — PATH'dagi node.
set -euo pipefail
cd "$(dirname "$0")/.."
NODE_BIN="${NODE_BIN:-/root/.nvm/versions/node/v22.23.1/bin/node}"
[ -x "$NODE_BIN" ] || NODE_BIN="$(command -v node)"
exec "$NODE_BIN" --env-file=.env scripts/set-webhook.mjs