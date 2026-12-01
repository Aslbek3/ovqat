# Ovqat tanla — loyiha darajasidagi CLAUDE.md

> 3-daraja (loyiha). Umumiy qoidalar yuqori darajalarda: `~/.claude/CLAUDE.md` (global)
> va server/projects darajasidagi CLAUDE.md. Bu yerda faqat shu loyihaga xos narsalar.

@AGENTS.md

## Maqsad
"Bugun nima ovqat qilaman?" savoliga random javob beradigan mobil sayt.
Keyinchalik shu kod **Telegram Mini App** bo'ladi va **oila funksiyasi** qo'shiladi.
Hozir: **1-bosqich** — bitta foydalanuvchi, login yo'q.

## Stack
- Next.js 16 (App Router, Turbopack, `cacheComponents: true`) + React 19 + TypeScript
- Prisma **6.19** (pin qilingan) + SQLite — fayl: `prisma/ovqat.db`
  (Prisma 7+ driver adapter talab qiladi — ataylab 6 da qoldirilgan)
- Oddiy CSS (`app/globals.css`), Tailwind yo'q. Shrift — tizim shrifti
- PM2 (`ecosystem.config.js`, nomi `ovqat-tanla`)
- Interfeys tili: o'zbek (lotin). Vaqt zonasi: `Asia/Tashkent`

## Papka tuzilishi
```
app/
  layout.tsx            Telegram skripti, TelegramInit, BottomNav
  page.tsx              / — random tanlash (Picker)
  tarix/page.tsx        /tarix — tarix (HistoryList)
  ovqatlar/page.tsx     /ovqatlar — ovqatlar CRUD (DishManager)
  api/
    dishes/route.ts         GET ro'yxat, POST yaratish
    dishes/[id]/route.ts    PUT tahrirlash, DELETE o'chirish
    ingredients/route.ts    GET masalliqlar
    pick/route.ts           POST random tanlash
    history/route.ts        GET tarix, POST "Shuni qilaman"
    history/[id]/route.ts   DELETE yozuv
components/             Client komponentlar (Picker, HistoryList, DishManager, Chip, BottomNav, TelegramInit)
lib/
  constants.ts          Turlar, mahallar, mavsum mantiqi, DTO tiplari (server + client)
  db.ts                 PrismaClient singleton
  dishes.ts             DTO, validatsiya (server)
  pick.ts               Random + filtr + takrorlanmaslik mantiqi (server)
  client.ts             fetch helper, sana formatlash (client)
  telegram.ts           Telegram WebApp helperlari (haptic, confirm, BackButton)
prisma/
  schema.prisma         Dish, Ingredient (m2m), History
  migrations/           Prisma migratsiyalari (git'ga kiradi)
  seed-data.ts          107 ta taom, 29 ta masalliq
  seed.ts               Idempotent seed (upsert, tarixga tegmaydi)
ecosystem.config.js     PM2
```

## Arxitektura qarorlari
- Sahifalar statik qobiq + client komponentlar; ma'lumot faqat `/api/*` orqali.
  GET handlerlarda `await connection()` — cacheComponents prerender qilmasligi uchun.
- `cacheComponents` yoqilgan → sahifalar `<Activity>` bilan yashiriladi, `useEffect` qayta
  ko'ringanda qayta ishlaydi (tarix sahifasi shu tufayli o'zi yangilanadi).
  Client render paytida `new Date()`/`Math.random()` ishlatma — `useEffect` ichida qil.
- Mavsum: dek–fev = qish, iyun–avg = yoz. Qishda "yoz" taomlari, yozda "qish" taomlari chiqmaydi;
  bahor/kuzda hammasi chiqadi (`seasonAllows` — `lib/constants.ts`).
- "Uyda nima bor?": ovqatning **barcha** masalliqlari belgilangan bo'lishi kerak.
  Piyoz, sarimsoq, yog', tuz, ziravor, non — doim bor deb hisoblanadi (ro'yxatda yo'q).
- Takrorlanmaslik: oxirgi 7 kunda tarixga yozilganlar chiqmaydi (`NO_REPEAT_DAYS`).
  Natija bo'sh bo'lsa server har bir filtrni olib tashlaganda nechta ovqat chiqishini qaytaradi.
- Ovqat o'chirilsa tarix yozuvi qoladi (`dishId = null`, `dishName` saqlanadi).
- Telegram: `html[data-tg]` bo'lsa CSS `--tg-theme-*` ranglariga o'tadi, aks holda
  `prefers-color-scheme`. Telegram ichida `ready()`, `expand()`, haptic, BackButton.

## Buyruqlar
```bash
npm install                 # npm 11: install-script'lar package.json "allowScripts" da ruxsat etilgan
npm run setup               # prisma migrate deploy + seed (yangi muhitda)
npm run dev                 # dev server
npm run build               # prisma generate + next build
npm start                   # PORT env bo'yicha (masalan PORT=3070)
npm run db:seed             # seed'ni qayta yozish (xavfsiz)
npx prisma migrate dev --name <nom>   # sxema o'zgarganda (lokalda)
pm2 start ecosystem.config.js         # VPS'da
pm2 restart ovqat-tanla
```
`.env`: `DATABASE_URL="file:./ovqat.db"` (yo'l `prisma/` ga nisbatan). Namuna: `.env.example`.

## Holat
- [x] 1-bosqich: random, filtrlar, "Uyda nima bor?", mavsum, takrorlanmaslik, tarix, CRUD
- [x] Lokal build va tekshiruv (Windows, `vps(SSH)/miniapp`)
- [ ] VPS'ga ko'chirish: `/root/projects/ovqat-tanla/`, bo'sh port tanlash, PM2
- [ ] Domen + HTTPS (nginx) — Mini App uchun shart, alohida qilinadi

## Keyingi bosqichlar rejasi
1. **Deploy**: VPS'ga ko'chirish, bo'sh port, PM2 (`ecosystem.config.js` dagi PORT ni yangilash).
2. **Domen + HTTPS**: nginx reverse proxy (mavjud konfiglarga tegmasdan alohida fayl), certbot.
   Shunda `next start -H 127.0.0.1` ga o'tkazish mumkin.
3. **Telegram bot + Mini App**: BotFather'da bot, Menu Button → sayt URL.
   Serverda `initData` ni bot tokeni bilan HMAC orqali tekshirish (`lib/telegram-auth.ts`).
4. **Oila funksiyasi (2-bosqich)**:
   - `Family` (id, name, inviteCode), `Member` (id, telegramId, name, familyId)
   - `History.familyId` / `History.memberId` ga relation qo'shish (ustunlar tayyor, hozir null)
   - Takrorlanmaslik va tarix — oila bo'yicha (`@@index([familyId, cookedAt])` tayyor)
   - Ehtimol `Dish.familyId?` — oilaning shaxsiy ovqatlari (null = umumiy baza)
   - `Vote` (memberId, dishId, date, value) — oila a'zolari taklifga ovoz beradi
5. Qo'shimcha g'oyalar: ovqat rasmi, retsept havolasi, "sevimli" belgisi, statistika.
