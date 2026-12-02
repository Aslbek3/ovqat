# Ovqat tanla — dizayn tizimi ("zamonaviy o'zbek dasturxoni")

Iliq, toza, kitsch'siz. Mantiq va API'ga TEGILMAYDI — faqat ko'rinish. Hamma tokenlar `app/globals.css` boshida.

## Rang
| Token | Vazifasi |
|---|---|
| `--paper` | sahifa foni (iliq qog'oz / iliq to'q). Telegram ichida — Telegram bg |
| `--surface` | ko'tarilgan karta foni (faqat asosiy kartalar uchun) |
| `--flat` | chip, input, nozik to'ldirish |
| `--line` | ingichka ajratgich chizig'i |
| `--text`, `--hint` | matn / ikkinchi darajali matn (meta, miqdor, son — SHU ranglarda, aksentda EMAS) |
| `--primary` (+`--primary-ink`, `--primary-soft`) | Rishton lojuvard ko'ki: sarlavha urg'usi, faol holat, havola, faol chip, tonal tugma |
| `--cta` (+`--cta-ink`) | ANOR aksenti — **ekranda faqat BITTA asosiy amal** (`.btn-cta`, `PrimaryAction`) va muhim holat. Boshqa joyda ishlatma |
| `--ok`, `--danger` | holatlar (matn/ikonka) |
| `--suyuq-*`, `--quyuq-*`, `--xamirli-*`, `--salat-*` (`-bg`, `-ink`) | 4 ta taom turi. Elementga `className={catClass(category)}` bering → ichida `var(--cat-bg)` / `var(--cat-ink)` |

Telegram ichida (`html[data-tg]`) faqat `--paper/--surface/--text/--hint` Telegram mavzusidan keladi. Primary, CTA va taom ranglari o'zimizniki. Telegram `button_color`ni HECH QACHON accent sifatida ishlatma.
Kontrast WCAG AA (≥4.5:1): matn faqat `--text`/`--hint`/`--cat-ink`/`--primary` bilan `--paper`/`--surface`/`--cat-bg` ustida. Boshqa rang kombinatsiyasi o'ylab topma.

## Tipografika
- Sarlavhalar: `font-family: var(--font-display)` (Unbounded). Matn: `var(--font-body)` (Onest) — body'da allaqachon.
- O'lchamlar FAQAT shkaladan: `--fs-12 / 14 / 16 / 20 / 28 / 36`. Qalinliklar: 400, 500, 600, 700 (800+ YO'Q).
- Namuna: ekran sarlavhasi (h1) 20–28 display 600; karta nomi 20–28 display 600; meta 14 hint; eyebrow/yorliq 12 uppercase 600 hint.

## Ikonkalar
- `lucide-react`, hammasi bitta qalinlikda (`strokeWidth={2}`, klass `ico`; o'lcham 16–24).
- UI'dagi BARCHA emoji ikonkalarni lucide bilan almashtir: 👍 `ThumbsUp`, 👎 `ThumbsDown`, ❤️ `Heart` (to'ldirilgan: `fill="currentColor"`), 🚫 `Ban`, ⏱ `Clock`, 👥 `Users`, 💰 `Coins`, 📖 `BookOpen`, ▶️ `Play`, 🛒 `ShoppingCart`, 📅 `CalendarDays`, 🔍 `Search`, ⚙️ `SlidersHorizontal`, 🎲 `Dices`, ✅ `Check`, ✕ `X`, ▼/▲ `ChevronDown/Up`, › `ChevronRight`, ← `ArrowLeft`, 🔄 `RefreshCw`, 🗑 `Trash2`, + `Plus`, − `Minus`, 👩‍🍳 `ChefHat`, 🙋 `Hand`, 👑 `Crown`, ⚠️ `TriangleAlert`, 🥩 `Beef`, 🌱 `Leaf`, 🥗 `Salad`, ⚡ `Zap`, 🌅 `Sunrise`, ☀️ `Sun`, 🌙 `Moon`, ⋯ `Ellipsis`, ✏️ `Pencil`, ↩️ `Undo2`, 📊 `ChartColumn`, 📜 `ScrollText`, 📋 `ClipboardList`, 🗂 `FolderCog`, 🔑 `KeyRound`, 👨‍👩‍👧 `UsersRound`, 🏠 `House`, 📱 `Smartphone`, ⏸ `Pause`, 📲 `ExternalLink`, 🔒 `Lock`, 🧺 `Basket` (yo'q bo'lsa `ShoppingBasket`).
- **Emoji faqat taom "rasmi"**: `<CatCircle emoji=… category=… size=… />` (kategoriya rangidagi doira ichida, katta). Boshqa joyda emoji yo'q (matn ichida ham).

## Umumiy bo'laklar (`components/ui.tsx`)
`catClass(cat)`, `CatCircle`, `Avatar`, `AvatarStack` (ovoz berganlar), `MetaRow` (vaqt · kishi · narx, lucide, hint rangida), `Ikat` (YAGONA naqsh — faqat "Bugun" kartasida, boshqa joyga naqsh qo'yma).
Umumiy CSS (globals.css): `.btn`, `.btn-cta`, `.btn-primary`, `.btn-secondary`, `.btn-soft`, `.btn-ghost`, `.btn-block`, `.sticky-cta`, `.iconbtn`, `.ico`, `.cat-circle`, `.meta`, `.avatar(-stack)`, `.flat-list`, `.flat-row`, `.chip(.active)`, `.chips`, `.input`, `.label`, `.sheet*`, `.segments/.segment`, `.toast`, `.skel`, `.notice`, `.error`, `.badge`.
**Asosiy amal**: `<PrimaryAction text onClick loading disabled visible inline />` — Telegram ichida MainButton (rangi o'zimizniki), tashqarida pastga yopishgan tugma. `inline` — sheet ichida.

## Komponent ierarxiyasi (hamma joyda bir xil oq karta BO'LMASIN)
1. **Asosiy karta** (hero): `--surface` fon + chiziq, katta radius (`--r-lg`), katta nom. Bosh sahifadagi "Bugun" kartasi, natija kartasi (kategoriya rangidagi fon), retsept hero (kategoriya rangidagi fon).
2. **Oddiy karta**: `--surface`, `--r-md`, ixcham — kamdan-kam (masalan, ertangi reja, panel).
3. **Tekis ro'yxat**: kartasiz, `.flat-list` + `.flat-row` (ajratgich chiziq) — bozorlik, masalliqlar, a'zolar, tarix, taomlar, xohlanganlar, qadamlar, sozlamalar.
Ro'yxatlarni KARTA ichiga solma.

## Bo'sh holatlar
Blok umuman ko'rsatilmasin yoki bitta kichik hint-matn qatori ("Hali hech narsa yo'q" + kerak bo'lsa kichik havola). Katta emoji/ikonkali bo'sh-holat bloklari YO'Q. Ro'yxat bo'sh bo'lsa sarlavhasini ham chiqarma (faqat "qo'shish" amali kerak bo'lsa — bitta kichik matnli tugma).

## Harakat
150–250 ms (`--dur: 180ms`), faqat `transform`/`opacity`. Bosilganda `transform: scale(0.97)` (`.btn`, `.chip`, `.iconbtn` da bor; yangi bosiladigan elementga ham qo'sh). `@media (prefers-reduced-motion: reduce)` da animatsiyalarni o'chir. Skeletlar yangi karta shakliga mos.

## Qoidalar
- Mantiq, API chaqiruvlari, hook'lar, props kontrakti, matn (o'zbekcha) o'zgarmaydi — faqat markup, className, ikonka va uslub.
- Mavsum yozuvi (bosh sahifadagi) olib tashlanadi (mantiq ishlayversin).
- Ovoz "0" ko'rsatilmaydi (faqat son > 0 bo'lsa).
- Hamma bosiladigan element ≥ 44px.
- Telegram MainButton/BackButton/haptic chaqiruvlari saqlansin.
