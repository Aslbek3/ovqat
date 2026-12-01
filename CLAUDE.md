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
  page.tsx              / — bosh sahifa (Picker)
  tarix/page.tsx        /tarix — tarix (HistoryList)
  ovqatlar/page.tsx     /ovqatlar — ovqatlar CRUD (DishManager)
  retsept/[id]/page.tsx /retsept/:id — retsept (RecipeView), params Suspense ichida
  api/
    dishes/route.ts         GET ro'yxat, POST yaratish
    dishes/[id]/route.ts    PUT tahrirlash, PATCH ❤️/🚫 belgilari, DELETE
    ingredients/route.ts    GET masalliqlar
    pick/route.ts           POST random tanlash
    today/route.ts          GET bugungi tanlov (Toshkent kuni)
    history/route.ts        GET tarix, POST "Shuni qilaman" (replaceId — almashtirish, cookedAt — tiklash)
    history/[id]/route.ts   DELETE yozuv
    recipes/[id]/route.ts   GET retsept, PUT retseptni to'liq almashtirish
components/
  Picker.tsx            Bosh sahifa: bugungi karta / tanlash / filtrlar / toast
  ResultCard.tsx        Natija kartasi + swipe (chap = Boshqasi, o'ng = Shuni qilaman)
  Toast.tsx             5 soniyalik "Bekor qilish" xabarchasi
  Skeleton.tsx          Yuklanish skeletlari
  RecipeView.tsx        Retsept sahifasi: kishi soni, belgilanadigan masalliqlar, qadamlar, tekshirildi, YouTube
  CookMode.tsx          Pishirish rejimi: bitta qadam butun ekranda, swipe, Wake Lock, taymer (ovoz + tebranish + haptic)
  RecipeEditor.tsx      Formadagi retsept tahrirlagich (qo'shish, o'chirish, ↑↓ tartib)
  HistoryList, DishManager, Chip, BottomNav, TelegramInit
lib/
  constants.ts          Turlar, mahallar, mavsum, isMeaty/isLight, DTO tiplari (server + client)
  dates.ts              Toshkent vaqti: dayKey, "Bugun/Kecha", avtomatik mahal (server + client)
  pick-core.ts          Random'ning SOF mantig'i: filtrlar, og'irliklar, takrorlanmaslik (bazasiz, test qilinadi)
  pick.ts               Bazadan kontekst yig'ib pick-core'ga beradi (server)
  filters.ts            Bosh sahifa filtrlari + kunlik sessiya (localStorage) mantig'i
  dishes.ts             DTO, validatsiya (server)
  recipe.ts             Birliklar, miqdorni qayta hisoblash/yaxlitlash, retsept validatsiyasi (server + client)
  db.ts                 PrismaClient singleton
  client.ts             fetch helper, normalize (client)
  telegram.ts           Telegram WebApp helperlari (haptic, confirm, BackButton)
prisma/
  schema.prisma         Dish (+isFavorite, isHidden, servings, isVerified), Ingredient (m2m), History,
                        RecipeIngredient, RecipeStep (dish o'chsa — cascade)
  migrations/           init, favorites_hidden, recipes
  recipes/              107 ta retsept seed' (suyuq/quyuq/xamirli/salat.ts), ixcham format — common.ts
  seed-data.ts          107 ta taom, 29 ta masalliq
  seed.ts               Idempotent seed (upsert; tarix, ❤️/🚫/✅ belgilari va tahrirlangan retseptlarga tegmaydi)
tests/
  pick.test.ts          og'irlik, 1 ta yetishmaydigan masalliq, sessiyada takrorlanmaslik, tez filtrlar
  session.test.ts       avtomatik mahal, kunlik sessiya
  recipe.test.ts        miqdorni qayta hisoblash va yaxlitlash, validatsiya, 107 seed retsept sifati
  migration.test.ts     vaqtinchalik bazada: eski migratsiyalar → ma'lumot → yangi migratsiya → hammasi saqlanganmi
  api.smoke.mjs         ishlab turgan serverga qarshi API testi (o'zi tozalaydi)
ecosystem.config.js     PM2
```

## Random mantig'i (`lib/pick-core.ts`)
1. **Qattiq filtrlar** (o'tmasa — chiqmaydi): 🚫 yashirilgan; mahal; tur; maks. vaqt; ⚡ Tez (≤30 daq);
   🥗 Yengil (`isLight`: xamirli emas, qizil go'sht va guruchsiz); 🥩/🌱 (`isMeaty`: go'sht, tovuq, baliq, kolbasa);
   "Uyda nima bor?" (ko'pi bilan 1 ta masalliq yetishmasin va kamida 1 tasi bo'lsin); 7 kunlik takrorlanmaslik.
2. **Sessiya**: "Boshqasi" bilan ko'rsatilganlar (`exclude`) hammasi tugaguncha chiqmaydi → keyin `cycled: true`.
3. **Navbat**: hamma masalliqi bor ovqatlar birinchi, keyin 1 tasi yetishmaydiganlar (kartada "Yetishmaydi: …").
4. **Og'irlik** (`dishWeight`, ko'paytiriladi; qiymatlar `WEIGHTS` da):
   - uzoq qilinmagan: `0.5 + kun/20` (7 kun → 0.85, 30 → 2, 60+ yoki hech → 3.5)
   - mavsum: mos ×1.5, teskari ×0.35 (bloklamaydi), "hamma"/bahor/kuz ×1
   - kecha suyuq → quyuq ×1.8, suyuq ×0.75 (va aksincha)
   - ❤️ sevimli ×2
5. Bo'sh natija → har bir faol filtr olib tashlansa nechta ovqat chiqishi qaytadi (yumshatish takliflari).

## Retseptlar
- Miqdorlar `Dish.servings` (standart 4) kishilik asosda. Sahifada 1–10 kishi tanlanadi, `scaleAmount` qayta hisoblaydi.
- Yaxlitlash (`roundNice`): dona/tish/bosh/bo'lak/chimdim — butun son, kamida 1; qoshiq/stakan/bog' — ½ gacha;
  g/ml — <10: 1, <100: 5, <1000: 10, aks holda 50 qadam; ≥1000 g/ml — kg/l bilan ko'rsatiladi. `amount = null` — "ta'bga ko'ra".
- Seed format: masalliq `"Nomi|miqdor|birlik"`, qadam `"daqiqa|Matn"` yoki `"Matn"`. Teglar (filtr) retseptda ham
  bo'lishi kerak — `tests/recipe.test.ts` tekshiradi. Seed retseptni faqat bo'sh taomga yozadi;
  hammasini qayta yozish: `npm run db:seed -- --force-recipes` (foydalanuvchi tahrirlari o'chadi!).
- `isVerified` boshlang'ich false — "⚠️ Tekshirilmagan"; foydalanuvchi "Tekshirildi ✅" bosadi.
- YouTube: `youtube.com/results?search_query=<nom> retsept`, Telegram ichida `WebApp.openLink`.
- Pishirish rejimi: Wake Lock (ishlamasa jim), taymer `endsAt` bo'yicha (fon rejimidan qaytganda ham aniq),
  tugaganda WebAudio "bip" + `navigator.vibrate` + Telegram haptic, "OK" bosilguncha takrorlanadi.
- Pastki menyu `usePathname` ishlatadi → layout'da `<Suspense>` ichida (dinamik `/retsept/[id]` prerender uchun).

## Bosh sahifa (UI)
- Bugun "Shuni qilaman" bosilgan bo'lsa — "Bugun: …" kartasi + "O'zgartirish" (yangi tanlov eskisini almashtiradi).
- "Shuni qilaman" → 5 s "Bekor qilish" (almashtirilgan bo'lsa eski yozuv asl vaqti bilan tiklanadi).
- Mahal sahifa ochilganda vaqtga qarab avtomatik: 05–11 nonushta, 11–16 tushlik, qolgani kechki.
- Filtrlar `localStorage`'da kunga bog'lab saqlanadi (`ovqat-tanla:session`), ertasi kuni tozalanadi;
  mahal oralig'i o'zgarsa faqat mahal yangilanadi.
- Animatsiyalar ~250–300 ms, faqat transform/opacity; blur va backdrop-filter ishlatilmaydi (sekin telefonlar).
  Swipe paytida React render qilinmaydi — transform to'g'ridan-to'g'ri DOM'ga yoziladi.

## Arxitektura qarorlari
- Sahifalar statik qobiq + client komponentlar; ma'lumot faqat `/api/*` orqali.
  GET handlerlarda `await connection()` — cacheComponents prerender qilmasligi uchun.
- `cacheComponents` yoqilgan → sahifalar `<Activity>` bilan yashiriladi, `useEffect` qayta
  ko'ringanda qayta ishlaydi (tarix va bugungi tanlov shu tufayli o'zi yangilanadi).
  Client render paytida `new Date()`/`Math.random()` ishlatma — `useEffect` ichida qil.
- Piyoz, sarimsoq, yog', tuz, ziravor, non — doim bor deb hisoblanadi (masalliqlar ro'yxatida yo'q).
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
npm test                    # unit testlar (node:test + tsx)
npm run test:api            # API smoke test (server ishlab turgan bo'lsin; BASE=http://127.0.0.1:3070)
npm run db:seed             # seed'ni qayta yozish (xavfsiz; retseptlar faqat bo'sh taomlarga)
npx prisma migrate dev --name <nom>   # sxema o'zgarganda (lokalda)
pm2 start ecosystem.config.js         # VPS'da
pm2 restart ovqat-tanla
```
`.env`: `DATABASE_URL="file:./ovqat.db"` (yo'l `prisma/` ga nisbatan). Namuna: `.env.example`.

## Holat
- [x] 1-bosqich: random, filtrlar, "Uyda nima bor?", mavsum, takrorlanmaslik, tarix, CRUD (teg: `1-bosqich`)
- [x] 2-bosqich: og'irlikli random, ❤️/🚫, tez filtrlar, swipe, bugungi karta, bekor qilish, skeletlar, testlar
- [x] 3-bosqich: retseptlar (107 ta), kishi soni, pishirish rejimi + taymer, retsept tahrirlagich
- [ ] VPS'ga ko'chirish: `/root/projects/ovqat-tanla/`, bo'sh port tanlash, PM2
- [ ] Domen + HTTPS (nginx) — Mini App uchun shart, alohida qilinadi
## Keyingi bosqichlar rejasi
1. **Deploy**: VPS'ga ko'chirish, bo'sh port, PM2 (`ecosystem.config.js` dagi PORT ni yangilash).
2. **Domen + HTTPS**: nginx reverse proxy (mavjud konfiglarga tegmasdan alohida fayl), certbot.
   Shunda `next start -H 127.0.0.1` ga o'tkazish mumkin.
3. **Telegram bot + Mini App**: BotFather'da bot, Menu Button → sayt URL.
   Serverda `initData` ni bot tokeni bilan HMAC orqali tekshirish (`lib/telegram-auth.ts`).
4. **Oila funksiyasi (3-bosqich)**:
   - `Family` (id, name, inviteCode), `Member` (id, telegramId, name, familyId)
   - `History.familyId` / `History.memberId` ga relation qo'shish (ustunlar tayyor, hozir null)
   - Takrorlanmaslik va tarix — oila bo'yicha (`@@index([familyId, cookedAt])` tayyor)
   - Ehtimol `Dish.familyId?` — oilaning shaxsiy ovqatlari (null = umumiy baza)
   - `Vote` (memberId, dishId, date, value) — oila a'zolari taklifga ovoz beradi
5. Qo'shimcha g'oyalar: ovqat rasmi, retsept havolasi, statistika.
