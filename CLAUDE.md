# Ovqat tanla — loyiha darajasidagi CLAUDE.md

> 3-daraja (loyiha). Umumiy qoidalar yuqori darajalarda: `~/.claude/CLAUDE.md` (global)
> va server/projects darajasidagi CLAUDE.md. Bu yerda faqat shu loyihaga xos narsalar.

@AGENTS.md

## Maqsad
Oila uchun "bugun nima pishiramiz?" Telegram Mini App'i: random tanlash, reja, ovoz berish,
bozorlik ro'yxati, retseptlar, bot xabarlari. Domen: `bugunovqat.duckdns.org`, bot: `@bugun_ovqat_bot`.

## Stack
- Next.js 16 (App Router, Turbopack, `cacheComponents: true`) + React 19 + TypeScript
- Prisma **6.19** (pin) + SQLite — fayl: `prisma/ovqat.db`
- Oddiy CSS (`app/globals.css`), Tailwind yo'q. Interfeys tili: o'zbek (lotin). Vaqt zonasi: `Asia/Tashkent`
- Bot: alohida jarayonsiz — webhook Next.js API route'da (`/api/telegram/webhook`)
- PM2 (`ecosystem.config.js`, nomi `ovqat-tanla`), `deploy.sh`

## Muhit o'zgaruvchilari (`.env`, git'ga tushmaydi — namuna `.env.example`)
`DATABASE_URL`, `BOT_TOKEN`, `BOT_USERNAME`, `MINIAPP_SHORT_NAME` (=app), `SUPERADMIN_TELEGRAM_ID`,
`WEBHOOK_SECRET` (A-Z a-z 0-9 _ -), `APP_URL` (https://bugunovqat.duckdns.org). Qiymatlarni foydalanuvchi qo'yadi.

## Buyruqlar
```bash
npm install && npm run setup     # migratsiya + seed
npm run dev | build | start      # start: PORT env (3070)
npm test                         # unit testlar (node:test + tsx; vaqtinchalik SQLite)
npm run test:api                 # ishlab turgan serverga qarshi smoke (initData'ni o'zi imzolaydi)
npm run webhook                  # webhook + menyu tugmasi + /start buyrug'ini o'rnatish
./deploy.sh [--no-webhook]       # VPS: pull → zaxira → npm ci → migratsiya+seed → build → PM2 → webhook
```
VPS talabi: **Node 20.9+** (deploy.sh tekshiradi). VPS tizim Node'i v12 — unga TEGILMAYDI; ilova nvm'dagi Node 22 bilan ishlaydi (pastdagi "VPS" bo'limi).

## Avtorizatsiya va rollar
- Har API so'rov `X-Telegram-Init-Data` sarlavhasi bilan keladi; server `lib/auth.ts` da HMAC (BOT_TOKEN) bilan
  tekshiradi, `auth_date` ≤ 24 soat. Foydalanuvchi = Telegram ID. Faqat `NODE_ENV=development` da `X-Dev-User: id|ism`.
- Telegram ichida ekanini PLATFORMA bo'yicha emas, `initData` bo'yicha aniqlaymiz (`getTg()` — telefon, Desktop, Web).
  Tashqarida (initData yo'q): "Bu ilova Telegram ichida ishlaydi" + botga o'tish tugmasi.
- Rollar (`lib/access.ts`, ruxsatlar SERVISLAR ichida `assertCan`): **owner** (a'zolar, kod, nom), **oshpaz**
  (reja, "tayyor", taom/retsept, bozorlik boshqarish, haftalik menyu, random), **a'zo** (ko'rish, 👍/👎, "xohlayman",
  ❤️/🚫, "olindi"). **SUPERADMIN** faqat umumiy katalogni (`?scope=catalog`) tahrirlaydi, hech bir oila ichini ko'rmaydi.
- Hamma so'rov `actor.groupId` bilan cheklanadi; boshqa oila resursi — 404.

## Papka tuzilishi
```
app/                    sahifalar (/, /bozorlik, /menyu, /menyu/hafta, /oila, /tarix, /ovqatlar, /statistika,
                        /katalog, /retsept/[id]) va api/* (config, me, groups, group, members, dishes, recipes,
                        pick, plans(+ready, vote), history, wishes, shopping, menu, stats, telegram/webhook)
components/             AppProvider (darvoza), Onboarding, Home, Picker, ResultCard, PlanCards, PlanSheet,
                        WishPanel, ShoppingView, FamilyView, MenuHub, WeekMenu, StatsView, DishManager,
                        RecipeView/CookMode/RecipeEditor, BottomNav, PrimaryAction (MainButton), Toast, Skeleton
lib/
  auth.ts access.ts api.ts env.ts   initData, ruxsatlar, route o'rami, env
  services/             groups, dishes, recipes, plans, shopping(+wishes), stats  (barcha biznes-mantiq)
  pick-core.ts          random'ning SOF mantig'i; pick.ts — bazadan oila konteksti
  bot.ts bot-format.ts notify.ts bot-handler.ts   Telegram API, xabar matnlari, xabar yuborish, webhook ishlovchi
  recipe.ts shopping.ts dates.ts filters.ts constants.ts types.ts telegram.ts client.ts
prisma/                 schema.prisma, migrations/, seed.ts, seed-data.ts, recipes/ (107 retsept)
scripts/set-webhook.mjs
tests/                  *.test.ts (unit, vaqtinchalik DB) + api.smoke.mjs + helpers/db.ts
```

## Ma'lumotlar modeli
- `Group` (type="oila", 6 belgili `code` — 0/O/1/I yo'q), `Member` (telegramId, isOwner, role, notify all|today|off,
  writeAccess). Model bir nechta guruhga ruxsat beradi, hozir kodda bitta guruh.
- `Dish.groupId = null` — umumiy katalog; `= id` — oilaning o'z taomi. Katalog retseptini oila o'zgartirsa —
  `RecipeIngredient/RecipeStep.groupId = oila` qatorlari (override); "Asl retseptga qaytarish" = shu qatorlarni o'chirish.
  `GroupDishState` — oila bo'yicha "Tekshirildi" va override porsiyasi.
- `MemberDishPref` (❤️/🚫 har a'zoniki). `Dish.legacy*` ustunlari — eski yagona foydalanuvchi belgilari; SUPERADMIN
  birinchi oilani yaratganda `MemberDishPref/GroupDishState` ga ko'chadi, eski `History` ham unga o'tadi.
- `Plan` (guruh+sana+mahal noyob; status rejada|tayyor) va `History` (haqiqatan pishirilgan) alohida;
  "Ovqat tayyor" → History + shu rejaning olinmagan bozorlik qatorlari o'chadi + "xohlayman" bajariladi.
- `PlanVote`, `Wish`, `ShoppingItem` (ko'rsatishda `mergeShopping` birlashtiradi; suv tushmaydi).
- `Dish.priceLevel` (1 arzon, 2 o'rtacha, 3 qimmat; seed qoidasi `prisma/prices.ts`: go'sht/baliq → 3, tovuq/kolbasa/pishloq/zamburug'/tvorog → 2, qolgani 1, go'sht oz bo'lganlar → 2).
  Kartada "👥 4 kishi · 💰 Arzon", tez filtr "💰 Arzon" (`cheap`), taom formasida tahrirlanadi.
- `PantryItem` — OILA uchun umumiy, saqlanadigan "uydagi mahsulotlar" (ingredient teglari). "Uyda nima bor?" chiplari shundan boshlanadi
  (kunlik sessiyaga bog'liq emas; "✕" faqat shu tanlov uchun o'chiradi). Bozorlikda "Olindi" → `lib/pantry.ts` `tagsForItem` mos teglarni
  avtomatik qo'shadi; "Ovqat tayyor" javobida `pantryOverlap` → oshpazga bitta tugma (`/api/pantry/consume`), majburiy emas.

## Random mantig'i (`lib/pick-core.ts`)
Qattiq filtrlar: yarmidan ko'pi yemaydigan ovqat chiqmaydi; mahal, tur, vaqt, ⚡Tez, 🥗Yengil, 🥩/🌱, "Uyda nima bor?"
(ko'pi bilan 1 masalliq yetishmasin), 7 kunlik takrorlanmaslik (OILA tarixi), sessiyada "Boshqasi" takrorlanmaydi.
Og'irlik (`WEIGHTS`): uzoq qilinmagan, mavsum (bloklamaydi), kecha suyuq→quyuq, ❤️ (a'zolar ulushiga ko'ra, 1 kishida ×2),
🚫 bitta a'zo ×0.3, 🙋 xohlangan ×2. Karta: "⚠️ Sardor yemaydi", "🙋 … xohlagan", "Yetishmaydi: …".

## Bot (`lib/notify.ts`, `lib/bot-handler.ts`)
- Webhook `X-Telegram-Bot-Api-Secret-Token` = `WEBHOOK_SECRET` bilan tekshiriladi (aks holda 403), har doim 200 qaytaradi.
- Xabarlar: reja (faqat bugun/ertaga, inline 👍/👎 + Ochish), "Ovqat tayyor", yangi "xohlayman"/a'zo (faqat oshpazlarga, notify=all).
  O'zgartirgan odamga yuborilmaydi; 22:00–07:00 yuborilmaydi; notify: all|today|off.
- Chat buyruqlari (`lib/bot-commands.ts`, ilovani ochmasdan; oilasi bo'lmasa "Avval ilovada oila yarating" + Ochish): `/ovqat` (oila og'irliklari bilan random
  karta; 📖 Retsept, 🔄 Boshqasi — shu xabarni tahrirlaydi, ✅ Rejaga — faqat oshpazga: mahal tanlanadi), `/bugun` (rejalar + 👍/👎),
  `/bozorlik` (olinmaganlar tugma → "olindi"), `/qidir <so'z>` (nom/masalliq, ≤5 natija, retsept tugmasi). Callback prefikslari: `v r n p m c b`.
  Uzun retsept qisqartiriladi, "📲 To'liq" tugmasi Mini App `/retsept/<id>` ni ochadi. `BOT_COMMANDS` ro'yxati `scripts/set-webhook.mjs` bilan bir xil bo'lishi shart (test tekshiradi).
- Inline 👍/👎: `callback_data = v:<planId>:<1|-1>`, ovoz ilovaga yoziladi, tugmalardagi sonlar yangilanadi
  (faqat bosilgan xabar; boshqa nusxalar keyingi bosishda yangilanadi).

## Next.js 16 eslatmalari
- cacheComponents: API wrapper'da `await connection()` (try/catch'dan TASHQARIDA!). Dinamik sahifa (`/retsept/[id]`) params `<Suspense>` ichida.
- Client render paytida `new Date()`/`Math.random()` ishlatma — `useEffect` ichida.
- Qavsli yo'l (`[id]`) fayllarini PowerShell `Set-Content` bilan yozma (andoza deb o'qiydi) — `[IO.File]::WriteAllText`.
- UI'ni tekshirish: production build'ni soxta Telegram muhitida (imzolangan initData, telegram.org skriptini to'sib) oching;
  `next dev` birinchi so'rovda sekin kompilyatsiya qiladi.

## VPS (production)
- **Domen:** https://bugunovqat.duckdns.org → nginx (`/etc/nginx/sites-enabled/ovqat-tanla`, HTTPS certbot) → `127.0.0.1:3220`
- **Papka:** `/root/projects/ovqat-tanla/` (repo `Aslbek3/ovqat`, branch main). Baza: `prisma/ovqat.db`. `.env` (600) — BOT_TOKEN va SUPERADMIN_TELEGRAM_ID ni egasi o'zi yozadi.
- **Node:** `/root/.nvm/versions/node/v22.23.1/bin/node` (nvm, default alias YO'Q — tizim Node'i v12 o'zgarmagan). `ecosystem.config.js` shu yo'lni `interpreter` qilib beradi (`NODE_BIN` bilan almashtiriladi).
- **PM2:** root daemonida `ovqat-tanla` (port 3220, faqat 127.0.0.1). Boshqa PM2 jarayonlari (`rootweb`, `savol-bot`), boshqa nginx saytlari va tizim Node'iga TEGMA.
- **Deploy:** `cd /root/projects/ovqat-tanla && ./deploy.sh` (git pull → zaxira → npm ci → migrate → seed → build → pm2 reload → webhook; `--no-webhook` bilan webhook'siz).
  Seed mavjud katalogni qayta yozmaydi (narx, vaqt, retseptlar saqlanadi).
- **Qiymatlar o'zgarsa:** `.env` ni tahrirlab → `pm2 restart ovqat-tanla --update-env`, so'ng `npm run webhook` (webhook + menyu tugmasi + buyruqlar ro'yxati).
  `BOT_USERNAME` build vaqtida kiritiladi (`NEXT_PUBLIC_BOT_USERNAME`) — o'zgarsa `./deploy.sh` (qayta build) kerak.
- **Zaxira:** cron har kuni 03:30 → `scripts/backup-db.sh` → `/root/backups/ovqat-tanla/ovqat-YYYY-MM-DD.db` (oxirgi 7 ta; `sqlite3 .backup` + integrity_check). deploy.sh ham migratsiyadan oldin `backups/` ga nusxa oladi.
- **Tekshiruv:** brauzerda domen faqat "Bu ilova Telegram ichida ishlaydi" + botga havola; initData'siz hamma API 401; `robots.txt` Disallow: /, noindex meta va `X-Robots-Tag`.
- Server haqida umumiy ma'lumot: `/root/vps/vps_holati.md` (server qoidasi: yangi loyiha odatda `/srv/<user>/` ga qo'yiladi — bu loyiha egasining aniq ko'rsatmasi bilan `/root/projects/` da, root PM2 ostida).

## Holat
- [x] 1–3-bosqich: random, filtrlar, tarix, retseptlar, pishirish rejimi
- [x] 4-bosqich: Mini App, oila, rollar, bot, bozorlik, haftalik menyu, statistika
- [x] 5-bosqich: chat buyruqlari, uydagi mahsulotlar, bosh sahifa qidiruvi, narx darajasi, initData bo'yicha aniqlash
- [x] VPS: Node 22 (nvm), `/root/projects/ovqat-tanla`, PM2, nginx + HTTPS (bugunovqat.duckdns.org), kunlik zaxira
- [ ] `.env` da BOT_TOKEN va SUPERADMIN_TELEGRAM_ID (egasi yozadi), so'ng `pm2 restart ovqat-tanla --update-env` va `npm run webhook`
- [ ] Telefonda qo'lda tekshirish (Wake Lock, taymer ovozi, haptic, swipe, requestWriteAccess, ulashish oynasi)

@OXIRGI-ISH.md

## Dizayn (6-bosqich)
Dizayn tizimi: `docs/design/DESIGN.md` (tokenlar `app/globals.css` boshida, qobiq `app/css/shell.css`, sahifa uslublari `app/css/{home,recipe,lists}.css`). Ikonkalar — lucide-react, emoji faqat taom "rasmi" (`CatCircle`). Anor (`--cta`) faqat bitta asosiy amalda. Telegram ichida faqat bg/text/hint Telegram mavzusidan. Har `page.tsx` da `export const instant = false` (kontent Telegram auth'dan keyin chiqadi). Skrinshotlar: `docs/design/shots/`.

## Dasturxon qo'shimchalari (7-bosqich)
Ichimlik/meva/desert = Dish (category ichimlik|meva|desert), asosiy random/menyu/filtr/statistikaga kirmaydi. Qoidalar: lib/extras-rules.ts (yagona fayl). Xabar shabloni: lib/menu-message.ts (bot va ulashish bir xil). Ulashish: savePreparedInlineMessage + Telegram.WebApp.shareMessage (lib/services/share.ts, lib/share-client.ts). Katalog qo'shimchalari: npm run db:seed-extras (faqat yetishmaydiganini qo'shadi, mavjudga tegmaydi). Shartnoma: docs/stage7-contract.md.

## Dizayn qaytarildi
Foydalanuvchi 6-bosqich dizaynini (Rishton ko'ki/Unbounded/lucide) yoqtirmadi — ko'rinish 5-bosqichdagi eskisiga qaytarildi, 7-bosqich funksiyalari saqlandi. Yangi dizayn kodi: git tegi design-v6 (54c4e35). docs/design/DESIGN.md endi amal qilmaydi.
