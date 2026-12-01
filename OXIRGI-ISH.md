# OXIRGI-ISH — sanali ish jurnali (eng yangisi tepada)

## 2026-12-01 — VPS'ga joylash (bugunovqat.duckdns.org)
- **Nima:** seed mavjud katalogni qayta yozmaydigan qilindi (`prisma/seed-lib.ts`); `ecosystem.config.js` (nvm Node 22 interpreter, port 3220, 127.0.0.1); `deploy.sh` nvm Node 22 bilan; `scripts/backup-db.sh` (kunlik, 7 nusxa); `robots.txt` + noindex; ochiq `/api/config` o'rniga bot nomi build vaqtida (`NEXT_PUBLIC_BOT_USERNAME`).
- **Nega:** Mini App'ni VPS'da ishga tushirish; tizim Node'i v12, boshqa loyihalar/PM2/nginx'ga tegmaslik kerak.
- **Qanday tekshirildi:** `npm test` (132 ta), `npm run test:api` (initData'siz 401, robots, noindex); VPS: `curl -I https://bugunovqat.duckdns.org`, `pm2 status`, `nginx -t`, `./deploy.sh --no-webhook`.
- **Diqqat (keyingi safar):** BOT_TOKEN va SUPERADMIN_TELEGRAM_ID egasi yozadi (`.env`). `BOT_USERNAME` o'zgarsa qayta build kerak. `pm2 save` root daemonining ro'yxatini saqlaydi (rootweb, savol-bot, ovqat-tanla). Server hujjati yangi loyihalar uchun `/srv/<user>/` ni tavsiya qiladi — bu loyiha egasi talabi bilan root ostida.