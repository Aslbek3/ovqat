# 7-bosqich shartnomasi: dasturxon menyusi va ulashish

Hamma agent shu hujjatga amal qiladi. Fayllar egaligi QAT'IY — boshqa agent faylini tahrirlamang.
`lib/constants.ts` (EXTRA_KINDS...), `lib/types.ts` (ExtraDTO, PlanExtraDTO, PlanDTO.drink/fruit/dessert) va `prisma/schema.prisma`
(Dish.emoji, Plan.drinkId/fruitId/dessertId, migratsiya `extras`) ALLAQACHON tayyor — o'zgartirmang (zarurat bo'lsa menga xabar).

## Ma'lumot modeli
- Qo'shimcha = `Dish` qatori, `category` ∈ {ichimlik, meva, desert}. `groupId = null` katalog, `groupId = X` oilaning o'zi qo'shgani.
- Retsept masalliqlari (ixtiyoriy) — `RecipeIngredient` (bozorlikka tushadi). Retsept qadamlari shart emas.
- `Plan.drinkId/fruitId/dessertId` — ixtiyoriy.
- Qo'shimchalar asosiy random (`/api/pick`), haftalik menyu (`/api/menu/generate`), `/api/dishes` ro'yxati, filtrlar, statistika (kategoriya bo'yicha),
  "Men xohlayman" asosiy ro'yxati va qidiruvga (HomeSearch asosiy) KIRMAYDI. Hamma shu so'rovlarda `category NOT IN extras` bo'lsin.

## API (server → client)
- `GET  /api/extras?kind=ichimlik|meva|desert` → `ExtraDTO[]` (katalog + oila o'zi; yashirilganlari ham flag bilan keladi)
- `POST /api/extras` (oshpaz) `{kind,name,season?,priceLevel?,emoji?,ingredients?:[{name,amount,unit}]}` → `ExtraDTO` (faqat oila ichida; noyob nom)
- `DELETE /api/extras/[id]` (oshpaz, faqat oilaning o'z qo'shimchasi) → `{ok:true}`
- `POST /api/extras/suggest` `{dishId, meal, date?, kinds?:ExtraKind[], exclude?:{ichimlik?:number[],meva?:number[],desert?:number[]}}`
  → `{ichimlik: ExtraDTO|null, meva: ExtraDTO|null, desert: ExtraDTO|null}` (faqat so'ralgan `kinds` to'ldiriladi; qolganlari null).
  Qoidalar `lib/extras-rules.ts` da (YAGONA fayl).
- `POST /api/plans` mavjud body + `drinkId?, fruitId?, dessertId?` (number | null | undefined).
  Yangi rejada undefined = yo'q; mavjud rejani o'zgartirishda undefined = o'zgarishsiz, null = olib tashlash. `PlanDTO` da `drink/fruit/dessert` qaytadi.
  Qo'shimcha ingredientlari bozorlikka qo'shiladi (rebuildShopping), pantry hisobga olinadi (qanday — mavjud asosiy taom mantig'iga qarang).
- `GET /api/wishes` o'zgarishsiz (faqat asosiy taomlar). `POST/DELETE /api/wishes {dishId}` qo'shimcha id bilan ham ishlaydi (ExtraDTO.wantedBy/wishedByMe).
- Ulashish: `POST /api/share/plan {planId}` → `{id:string}` (savePreparedInlineMessage natijasi) ; `POST /api/share/week {from?:YYYY-MM-DD, meal?}` → `{id:string}`;
  `GET /api/share/text?planId=N` yoki `?week=YYYY-MM-DD&meal=kechki` → `{text:string}` (zaxira: nusxalash/t.me/share uchun).

## Klient yordamchilari (A3 yozadi: `lib/share-client.ts`, A4 chaqiradi)
```ts
export type ShareResult = "shared" | "copied" | "link" | "cancelled" | "error";
export function sharePlan(planId: number): Promise<ShareResult>;
export function shareWeek(opts: { from?: string; meal?: string }): Promise<ShareResult>;
```
Tartib: Telegram.WebApp.shareMessage mavjud bo'lsa — prepared id bilan; bo'lmasa matnni nusxalab + `openTelegramLink("https://t.me/share/url?...")`.

## Xabar shabloni (YAGONA funksiya `lib/menu-message.ts`, A3)
```
🍽 <Mahal> ovqat · <kun>-<oy>

🍛 Taom: …
🍵 Ichimlik: …
🍎 Meva: …
🍨 Desert: …

👩‍🍳 <Ism> pishiryapti
— <Oila nomi> menyusi
```
Bo'sh qatorlar/maydonlar tashlab ketiladi. Oy nomlari o'zbekcha (yanvar … dekabr). Haftalik shablon: 7 kun, har kun bitta qator.

## Fayllar egaligi
- **A1 (ma'lumot/servislar):** `prisma/extras-data.ts`, `prisma/seed-extras.ts`, `prisma/seed.ts` (faqat seedExtras chaqirish), `lib/services/extras.ts`, `lib/services/dishes.ts`, `lib/services/plans.ts`, `lib/services/shopping.ts`, `lib/services/stats.ts`, `lib/pick.ts`, `lib/shopping.ts`, `app/api/extras/route.ts`, `app/api/extras/[id]/route.ts`, `app/api/plans/**`, `app/api/menu/**`, `app/api/pick/**`, `app/api/wishes/**`, `tests/extras-data.test.ts`, `tests/extras-services.test.ts`.
- **A2 (qoidalar):** `lib/extras-rules.ts`, `lib/services/extras-suggest.ts`, `app/api/extras/suggest/route.ts`, `tests/extras-rules.test.ts`.
  `extras-suggest.ts` Prisma'dan to'g'ridan-to'g'ri o'qiydi (A1 servislariga bog'lanmaydi): kandidatlar = `Dish where category=kind and (groupId null or oila)`, so'nggi 3 kun rejalari (Plan.drinkId...), a'zolar MemberDishPref.
- **A3 (xabar/ulashish):** `lib/menu-message.ts`, `lib/bot-format.ts`, `lib/notify.ts`, `lib/bot-commands.ts`, `lib/bot-handler.ts`, `lib/bot.ts`, `lib/dates.ts` (faqat qo'shish), `lib/services/share.ts`, `app/api/share/**`, `lib/share-client.ts`, `lib/telegram.ts` (faqat funksiya qo'shish), `tests/menu-message.test.ts`, `tests/share.test.ts`.
- **A4 (UI):** `components/ExtrasRows.tsx` (yangi), `components/ExtraPicker.tsx` (yangi), `components/ExtrasManager.tsx` (yangi), `components/ResultCard.tsx`, `components/PlanSheet.tsx`, `components/PlanCards.tsx`, `components/WeekMenu.tsx`, `components/Picker.tsx`, `components/MenuHub.tsx`, `app/css/extras.css` (yangi; layout.tsx'ga import qo'shishni A4 qiladi: `app/layout.tsx` faqat shu import qatori).

Dizayn: `docs/design/DESIGN.md` (stage 6 tizimi). Qo'shimchalar ASOSIY taomdan kichikroq, ikkinchi darajali; ikonkalar lucide, emoji faqat taom "rasmi" (CatCircle emas — qo'shimcha uchun kichik doira `ui.tsx`ga tegmay `extras.css` da).
Hamma agent: faqat `npx tsc --noEmit` va o'z testlarini (`npx tsx --test tests/<fayl>`) ishga tushiradi; build/server/commit YO'Q.
