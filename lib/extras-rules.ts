// Dasturxon qo'shimchalari (ichimlik / meva / desert) uchun YAGONA moslik qoidalari fayli.
// Sof funksiyalar: baza yo'q, rand tashqaridan beriladi (testlar uchun). Og'irliklar pick-core uslubida:
// har bir qoida bitta ko'paytuvchi; hech narsa to'liq bloklamaydi (🚫 va exclude bundan mustasno),
// shuning uchun nomzod qolsa, doim nimadir qaytadi.
import { monthInTashkent, type ExtraKind, type MealKey } from "./constants";

// ---------------------------------------------------------------- turlar
export type ExtraCandidate = {
  id: number;
  kind: ExtraKind;
  name: string;
  /** hamma | qish | yoz */
  season: string;
  priceLevel: number;
};

export type MainDishInfo = {
  name: string;
  /** suyuq | quyuq | xamirli | salat */
  category: string;
  /** Masalliq teglari nomlari: go'sht, guruch, yog' ... */
  ingredients: string[];
  priceLevel?: number;
};

export type SuggestInput<T extends ExtraCandidate = ExtraCandidate> = {
  main: MainDishInfo;
  meal: MealKey | string;
  /** Bugungi sana (oy/mavsum shundan olinadi). Berilmasa — hozir */
  date?: Date;
  candidates: T[];
  /** Qo'shimcha id -> necha kun oldin ishlatilgan (faqat oxirgi 3 kun hisobga olinadi) */
  recentDaysAgo?: Map<number, number>;
  /** Biror a'zo 🚫 bosgan id'lar — umuman chiqmaydi */
  hiddenIds?: Iterable<number>;
  /** Biror a'zo ❤️ bosgan id'lar — ko'proq chiqadi */
  favoriteIds?: Iterable<number>;
  /** "Xohlayman" deyilgan id'lar — kuchli ustunlik */
  wantedIds?: Iterable<number>;
  /** 🔄 qayta tanlash: ko'rsatib bo'lingan id'lar */
  exclude?: Iterable<number>;
  /** Qaysi turlar kerak (default: hammasi) */
  kinds?: ExtraKind[];
};

export type ExtraSuggestion<T extends ExtraCandidate = ExtraCandidate> = {
  ichimlik: T | null;
  meva: T | null;
  desert: T | null;
};

// ---------------------------------------------------------------- sozlanadigan konstantalar
export const EXTRA_WEIGHTS = {
  // --- umumiy
  favorite: 2.2,
  wanted: 4,
  /** Oxirgi 3 kunda (0 = bugun, boshqa mahal) ishlatilgan: kun -> ko'paytuvchi */
  recent: { 0: 0.1, 1: 0.1, 2: 0.2, 3: 0.35 } as Record<number, number>,
  recentDays: 3,
  /** Hech qachon 0 bo'lmasin: nomzod qolsa, doim tanlanadi */
  floor: 0.002,
  seasonFieldMatch: 1.3,
  seasonFieldOff: 0.5,

  // --- ichimlik: taom bilan juftlik
  /** Osh/palov/qovurma/manti/somsa kabi yog'li quyuq taomlar */
  fattyKokChoy: 5,
  fattyQoraChoy: 1.8,
  fattyLimonli: 1.5,
  fattyOtherTea: 1.2,
  fattySweetMilk: 0.4,
  /** Sho'rva (suyuq) */
  soupQoraChoy: 3,
  soupKokChoy: 1.3,
  soupSweetMilk: 0.6,

  // --- ichimlik: mavsum
  winterHot: 1.8,
  winterCold: 0.4,
  summerCold: 2.2,
  /** Yozda faqat qahva/kakao kamayadi (choy kun bo'yi ichiladi) */
  summerHeavyHot: 0.35,

  // --- ichimlik: nonushta
  breakfastBreakfastDrink: 1.8,
  breakfastCold: 0.4,

  // --- meva
  fruitInSeason: 3,
  fruitOutOfSeason: 0.15,

  // --- desert
  heavyMainLightDessert: 2.5,
  heavyMainMediumDessert: 1,
  heavyMainHeavyDessert: 0.3,
  breakfastHeavyDessert: 0.08,
  breakfastLightDessert: 1,
  summerIceCream: 1.8,
  winterIceCream: 0.6,
};

// ---------------------------------------------------------------- kalit so'zlar (kichik harf, ' bilan)
/** Yog'li, og'ir taom nomlari */
export const FATTY_MAIN_WORDS = ["osh", "palov", "plov", "qovurma", "manti", "somsa", "samsa", "dimlama", "kabob", "shashlik", "norin", "beshbarmoq", "chebureki", "qozon"];
/** Ichimliklar */
const KOK_CHOY = ["ko'k choy", "yashil choy"];
const QORA_CHOY = ["qora choy"];
const LIMONLI = ["limonli"];
const HOT_WORDS = ["choy", "qahva", "kofe", "kakao", "na'matak", "glintvein", "issiq"];
const HEAVY_HOT_WORDS = ["qahva", "kofe", "kakao"];
const COLD_WORDS = ["ayron", "kompot", "sharbat", "limonad", "qatiq", "kefir", "muzli", "sovuq", "morsa", "kola", "sok"];
const SWEET_MILK_WORDS = ["sut", "kakao", "qahva", "kofe", "limonad", "kola", "sharbat", "shirin"];
const BREAKFAST_DRINK_WORDS = ["choy", "sut", "qahva", "kofe", "kakao"];
/** Desertlar */
const HEAVY_DESSERT_WORDS = ["tort", "napoleon", "medovik", "pirojnoe", "chak-chak", "chak chak", "paxlava", "baklava", "cheesecake", "chizkeyk", "brauni", "shokolad", "kek", "pecheniye"];
const LIGHT_DESSERT_WORDS = ["mevali salat", "muzqaymoq", "jele", "yogurt", "sufle", "pudding", "mevali", "sorbet"];
const MEDIUM_DESSERT_WORDS = ["halvo", "holvaytar", "navvot", "shirinlik"];
const ICE_CREAM_WORDS = ["muzqaymoq", "sorbet"];

/** Meva nomi -> pishgan oylar (1–12). Kalit so'z nomning ichida bo'lsa mos keladi. */
export const FRUIT_MONTHS: Record<string, number[]> = {
  tarvuz: [7, 8, 9, 10],
  qovun: [7, 8, 9, 10],
  "o'rik": [6, 7],
  shaftoli: [7, 8, 9],
  "olxo'ri": [7, 8, 9],
  gilos: [5, 6, 7],
  olcha: [6, 7],
  qulupnay: [5, 6],
  uzum: [8, 9, 10, 11],
  behi: [9, 10, 11, 12],
  anor: [9, 10, 11, 12, 1],
  xurmo: [10, 11, 12, 1],
  mandarin: [11, 12, 1, 2],
  apelsin: [11, 12, 1, 2, 3],
  olma: [8, 9, 10, 11, 12, 1, 2, 3],
  nok: [8, 9, 10, 11, 12],
  anjir: [8, 9, 10],
};
/** Quritilgan/konserva mevalar butun yil */
const ALWAYS_FRUIT_WORDS = ["quruq", "quritilgan", "kompot", "mevali assorti", "assorti"];

// ---------------------------------------------------------------- yordamchilar
export function norm(s: string): string {
  return s.toLowerCase().replace(/[ʻʼ’‘`´′]/g, "'").replace(/\s+/g, " ").trim();
}
const has = (name: string, words: string[]) => words.some((w) => name.includes(w));
const hasWord = (name: string, words: string[]) => words.some((w) => new RegExp(`(^|[^a-z'])${w}([^a-z']|$)`).test(name));

/** Oy -> mavsum: dek–fev qish, iyun–avg yoz, qolgani null */
export function seasonOfMonth(month: number): "qish" | "yoz" | null {
  if (month === 12 || month <= 2) return "qish";
  if (month >= 6 && month <= 8) return "yoz";
  return null;
}

/** Yog'li og'ir taommi (osh, palov, qovurma, manti, somsa... yoki go'shtli+yog'li quyuq/xamirli) */
export function isFattyMain(main: MainDishInfo): boolean {
  const n = norm(main.name);
  if (hasWord(n, FATTY_MAIN_WORDS)) return true;
  const ing = main.ingredients.map(norm);
  const meat = ing.includes("go'sht");
  const fat = ing.includes("yog'") || ing.includes("yog");
  return (main.category === "quyuq" || main.category === "xamirli") && meat && fat;
}

/** Desert tanlash uchun "og'ir" taom: yog'li yoki (quyuq/xamirli va narxi 3) */
export function isHeavyMain(main: MainDishInfo): boolean {
  if (isFattyMain(main)) return true;
  return (main.category === "quyuq" || main.category === "xamirli") && (main.priceLevel ?? 2) >= 3;
}

export function daysAgoFactor(daysAgo: number | undefined): number {
  if (daysAgo === undefined || daysAgo < 0 || daysAgo > EXTRA_WEIGHTS.recentDays) return 1;
  return EXTRA_WEIGHTS.recent[Math.round(daysAgo)] ?? 1;
}

// ---------------------------------------------------------------- ichimlik
export function drinkFactor(name: string, ctx: { main: MainDishInfo; meal: string; season: "qish" | "yoz" | null }): number {
  const W = EXTRA_WEIGHTS;
  const n = norm(name);
  const isKok = has(n, KOK_CHOY);
  const isQora = has(n, QORA_CHOY);
  const isLimonli = has(n, LIMONLI) && n.includes("choy");
  const isTea = n.includes("choy");
  const isCold = has(n, COLD_WORDS) && !isLimonli;
  const isHot = !isCold && has(n, HOT_WORDS);
  const isHeavyHot = has(n, HEAVY_HOT_WORDS);
  const isSweetMilk = !isTea || n.includes("sut") ? has(n, SWEET_MILK_WORDS) : false;
  let w = 1;

  // Taom bilan juftlik
  if (isFattyMain(ctx.main)) {
    if (isKok) w *= W.fattyKokChoy;
    else if (isQora) w *= W.fattyQoraChoy;
    else if (isLimonli) w *= W.fattyLimonli;
    else if (isTea && !isSweetMilk) w *= W.fattyOtherTea;
    if (isSweetMilk) w *= W.fattySweetMilk;
  } else if (ctx.main.category === "suyuq") {
    if (isQora) w *= W.soupQoraChoy;
    else if (isKok) w *= W.soupKokChoy;
    if (isSweetMilk) w *= W.soupSweetMilk;
  }

  // Mavsum
  if (ctx.season === "qish") {
    if (isHot) w *= W.winterHot;
    else if (isCold) w *= W.winterCold;
  } else if (ctx.season === "yoz") {
    if (isCold) w *= W.summerCold;
    else if (isHeavyHot) w *= W.summerHeavyHot;
  }

  // Nonushta: choy/sut/qahva
  if (ctx.meal === "nonushta") {
    if (has(n, BREAKFAST_DRINK_WORDS)) w *= W.breakfastBreakfastDrink;
    else if (isCold) w *= W.breakfastCold;
  }
  return w;
}

// ---------------------------------------------------------------- meva
/** null = bu meva uchun jadvalda ma'lumot yo'q */
export function fruitInSeason(name: string, month: number): boolean | null {
  const n = norm(name);
  if (has(n, ALWAYS_FRUIT_WORDS)) return null;
  for (const [key, months] of Object.entries(FRUIT_MONTHS)) {
    if (n.includes(key)) return months.includes(month);
  }
  return null;
}

export function fruitFactor(c: ExtraCandidate, month: number): number {
  const inSeason = fruitInSeason(c.name, month);
  if (inSeason === null) return 1; // butun yil (banan, limon, kivi...) — mavsum maydoni umumiy qoidada
  return inSeason ? EXTRA_WEIGHTS.fruitInSeason : EXTRA_WEIGHTS.fruitOutOfSeason;
}

// ---------------------------------------------------------------- desert
export function dessertFactor(name: string, ctx: { main: MainDishInfo; meal: string; season: "qish" | "yoz" | null }): number {
  const W = EXTRA_WEIGHTS;
  const n = norm(name);
  const heavy = has(n, HEAVY_DESSERT_WORDS);
  const light = !heavy && has(n, LIGHT_DESSERT_WORDS);
  const medium = !heavy && !light && has(n, MEDIUM_DESSERT_WORDS);
  let w = 1;
  if (ctx.meal === "nonushta") {
    if (heavy) w *= W.breakfastHeavyDessert;
    else if (light) w *= W.breakfastLightDessert;
  }
  if (isHeavyMain(ctx.main)) {
    if (light) w *= W.heavyMainLightDessert;
    else if (medium) w *= W.heavyMainMediumDessert;
    else if (heavy) w *= W.heavyMainHeavyDessert;
  }
  if (has(n, ICE_CREAM_WORDS)) {
    if (ctx.season === "yoz") w *= W.summerIceCream;
    else if (ctx.season === "qish") w *= W.winterIceCream;
  }
  return w;
}

// ---------------------------------------------------------------- umumiy og'irlik
// Intl.DateTimeFormat qimmat — oyni sana bo'yicha keshlaymiz
const monthCache = new Map<number, number>();
function monthOf(date: Date): number {
  const t = date.getTime();
  let m = monthCache.get(t);
  if (m === undefined) {
    m = monthInTashkent(date);
    if (monthCache.size > 500) monthCache.clear();
    monthCache.set(t, m);
  }
  return m;
}
const toSet = (it?: Iterable<number>) => new Set(it ?? []);

/** Bitta nomzodning og'irligi (🚫 va exclude bu yerda tekshirilmaydi — suggestExtra'da) */
export function extraWeight(c: ExtraCandidate, input: SuggestInput, sets?: { favorite: Set<number>; wanted: Set<number> }): number {
  const W = EXTRA_WEIGHTS;
  const month = monthOf(input.date ?? new Date());
  const season = seasonOfMonth(month);
  const ctx = { main: input.main, meal: String(input.meal), season };
  let w = 1;
  if (c.kind === "ichimlik") w *= drinkFactor(c.name, ctx);
  else if (c.kind === "meva") w *= fruitFactor(c, month);
  else w *= dessertFactor(c.name, ctx);

  // Nomning o'z mavsum maydoni (hamma/qish/yoz). Mevada jadvali bor bo'lsa — jadval hal qiladi.
  const tableHandled = c.kind === "meva" && fruitInSeason(c.name, month) !== null;
  if (!tableHandled && season && c.season !== "hamma" && (c.season === "qish" || c.season === "yoz")) {
    w *= c.season === season ? W.seasonFieldMatch : W.seasonFieldOff;
  }

  w *= daysAgoFactor(input.recentDaysAgo?.get(c.id));
  const favorite = sets?.favorite ?? toSet(input.favoriteIds);
  const wanted = sets?.wanted ?? toSet(input.wantedIds);
  if (favorite.has(c.id)) w *= W.favorite;
  if (wanted.has(c.id)) w *= W.wanted;
  return Math.max(w, W.floor);
}

function weightedPick<T>(items: T[], weight: (t: T) => number, rand: () => number): T {
  const ws = items.map(weight);
  const total = ws.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

/**
 * Bitta tur uchun tanlov. 🚫 (biror a'zo yashirgan) hech qachon chiqmaydi.
 * exclude (🔄) bilan hammasi tugab qolsa — exclude e'tiborga olinmaydi (aylanadi), lekin 🚫 hamisha.
 * Nomzod bo'lmasa — null.
 */
export function suggestExtra<T extends ExtraCandidate>(kind: ExtraKind, input: SuggestInput<T>, rand: () => number = Math.random): T | null {
  const hidden = toSet(input.hiddenIds);
  const exclude = toSet(input.exclude);
  const sets = { favorite: toSet(input.favoriteIds), wanted: toSet(input.wantedIds) };
  const visible = input.candidates.filter((c) => c.kind === kind && !hidden.has(c.id));
  if (visible.length === 0) return null;
  const fresh = visible.filter((c) => !exclude.has(c.id));
  const pool = fresh.length > 0 ? fresh : visible;
  return weightedPick(pool, (c) => extraWeight(c, input, sets), rand);
}

/** Uch tur uchun tanlov; faqat so'ralgan `kinds` to'ldiriladi, qolgani null. */
export function suggestExtras<T extends ExtraCandidate>(input: SuggestInput<T>, rand: () => number = Math.random): ExtraSuggestion<T> {
  const kinds = input.kinds ?? (["ichimlik", "meva", "desert"] as ExtraKind[]);
  const out: ExtraSuggestion<T> = { ichimlik: null, meva: null, desert: null };
  for (const k of kinds) out[k] = suggestExtra(k, input, rand);
  return out;
}
