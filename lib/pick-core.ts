// Random tanlashning sof mantig'i: baza yo'q, faqat ma'lumot kiradi → natija chiqadi.
// Shuning uchun to'liq test qilinadi (tests/pick.test.ts).
import { NO_REPEAT_DAYS, isLight, isMeaty, type DishDTO, type IngredientDTO, type PickedDish } from "./constants";

export type PickRequest = {
  meals: string[]; // bo'sh = hammasi
  categories: string[]; // bo'sh = hammasi
  maxTime: number | null;
  have: number[]; // "Uyda nima bor?" — masalliq id'lari; bo'sh = tekshirilmaydi
  light: boolean; // 🥗 Yengil
  cheap: boolean; // 💰 Arzon (priceLevel = 1)
  meat: "with" | "without" | null; // 🥩 Go'shtli / 🌱 Go'shtsiz
  ignoreRecent: boolean; // 7 kunlik takrorlanmaslikni vaqtincha o'chirish
  exclude: number[]; // shu sessiyada allaqachon ko'rsatilganlar
};

export type RelaxKey = "meals" | "categories" | "maxTime" | "have" | "light" | "cheap" | "meat" | "recent";

export type PickContext = {
  now: Date;
  season: "qish" | "yoz" | null;
  /** Har bir ovqat oxirgi marta qachon qilingan (butun tarix bo'yicha) */
  lastCooked: Map<number, Date>;
  /** Kecha qilingan ovqatlarning turlari */
  yesterdayCategories: Set<string>;
  // ---- Oila bo'yicha (ixtiyoriy; berilmasa: 1 a'zo, hech kim belgilamagan) ----
  /** Oiladagi a'zolar soni */
  memberCount?: number;
  /** Ovqat → ❤️ bosgan a'zolar soni */
  favCounts?: Map<number, number>;
  /** Ovqat → 🚫 bosgan (yemaydigan) a'zolar ismlari */
  dislikers?: Map<number, string[]>;
  /** Ovqat → "xohlayman" degan a'zolar ismlari (bajarilmagan so'rovlar) */
  wished?: Map<number, string[]>;
};

export type PickResponse =
  | { dish: PickedDish; poolSize: number; cycled: boolean }
  | { dish: null; suggestions: { key: RelaxKey; count: number }[] };

export const WEIGHTS = {
  /** Hamma a'zo ❤️ bossa shuncha; bir qismi bossa — shu nisbatda */
  favorite: 2,
  /** Kim yemasa — ovqat kamroq chiqadi */
  dislike: 0.3,
  /** "Men buni xohlayman" */
  wish: 2,
  seasonMatch: 1.5,
  seasonOff: 0.35,
  contrast: 1.8,
  sameAsYesterday: 0.75,
  /** Hech qilinmagan ovqat shuncha kun oldin qilingandek hisoblanadi */
  neverCookedDays: 60,
};

export function parsePickRequest(body: unknown): PickRequest {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const strs = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
  const nums = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter(Number.isFinite) : []);
  const mt = Number(b.maxTime);
  return {
    meals: strs(b.meals),
    categories: strs(b.categories),
    maxTime: Number.isFinite(mt) && mt > 0 ? mt : null,
    have: nums(b.have),
    light: b.light === true,
    cheap: b.cheap === true,
    meat: b.meat === "with" || b.meat === "without" ? b.meat : null,
    ignoreRecent: b.ignoreRecent === true,
    exclude: nums(b.exclude),
  };
}

export function daysSince(date: Date | undefined, now: Date): number | null {
  return date ? (now.getTime() - date.getTime()) / 864e5 : null;
}

/** Qancha uzoq qilinmagan bo'lsa, shuncha og'ir: 7 kun → 0.85, 30 kun → 2, 60+ kun yoki hech → 3.5 */
export function recencyFactor(days: number | null): number {
  const d = days === null ? WEIGHTS.neverCookedDays : Math.min(Math.max(days, 0), WEIGHTS.neverCookedDays);
  return 0.5 + d / 20;
}

/** Mavsum bloklamaydi — faqat og'irlikni o'zgartiradi */
export function seasonFactor(dishSeason: string, now: "qish" | "yoz" | null): number {
  if (dishSeason === "hamma" || now === null) return 1;
  return dishSeason === now ? WEIGHTS.seasonMatch : WEIGHTS.seasonOff;
}

/** Kecha suyuq bo'lsa — bugun quyuqqa ustunlik, va aksincha */
export function contrastFactor(category: string, yesterday: Set<string>): number {
  const ateSuyuq = yesterday.has("suyuq");
  const ateQuyuq = yesterday.has("quyuq");
  if (ateSuyuq === ateQuyuq) return 1; // ikkalasi ham yoki hech biri
  const want = ateSuyuq ? "quyuq" : "suyuq";
  const same = ateSuyuq ? "suyuq" : "quyuq";
  if (category === want) return WEIGHTS.contrast;
  if (category === same) return WEIGHTS.sameAsYesterday;
  return 1;
}

/** ❤️: oila a'zolarining qancha qismi sevsa, shuncha oshadi (1 kishilik oilada ×2) */
export function favoriteFactor(favCount: number, memberCount: number): number {
  if (favCount <= 0) return 1;
  return 1 + (WEIGHTS.favorite - 1) * Math.min(1, favCount / Math.max(1, memberCount));
}

/** 🚫: yarmidan ko'pi yemasa — umuman chiqmaydi (×0 emas, tanlovdan chiqariladi) */
export function isExcludedByDislikes(dishId: number, ctx: PickContext): boolean {
  const d = ctx.dislikers?.get(dishId)?.length ?? 0;
  return d > 0 && d * 2 > Math.max(1, ctx.memberCount ?? 1);
}

/** 🚫: kamida bittasi yemasa — ×0.3 */
export function dislikeFactor(dishId: number, ctx: PickContext): number {
  return (ctx.dislikers?.get(dishId)?.length ?? 0) > 0 ? WEIGHTS.dislike : 1;
}

export function dishWeight(d: DishDTO, ctx: PickContext): number {
  return (
    recencyFactor(daysSince(ctx.lastCooked.get(d.id), ctx.now)) *
    seasonFactor(d.season, ctx.season) *
    contrastFactor(d.category, ctx.yesterdayCategories) *
    favoriteFactor(ctx.favCounts?.get(d.id) ?? 0, ctx.memberCount ?? 1) *
    dislikeFactor(d.id, ctx) *
    (ctx.wished?.has(d.id) ? WEIGHTS.wish : 1)
  );
}

/**
 * "Uyda nima bor?" tekshiruvi.
 * Qaytaradi: yetishmaydigan masalliqlar ([] = hammasi bor), yoki null = mos emas.
 * Ko'pi bilan 1 ta masalliq yetishmasa bo'ladi, lekin kamida bittasi uyda bo'lishi shart.
 */
export function missingIngredients(d: DishDTO, have: Set<number>): IngredientDTO[] | null {
  if (have.size === 0) return [];
  const missing = d.ingredients.filter((i) => !have.has(i.id));
  if (missing.length === 0) return [];
  if (missing.length > 1 || missing.length === d.ingredients.length) return null;
  return missing;
}

export function weightedPick<T>(items: T[], weight: (t: T) => number, rng: () => number = Math.random): T {
  const ws = items.map(weight);
  const total = ws.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

export function choose(all: DishDTO[], req: PickRequest, ctx: PickContext, rng: () => number = Math.random): PickResponse {
  const have = new Set(req.have);
  const missingCache = new Map<number, IngredientDTO[] | null>();
  const missing = (d: DishDTO) => {
    if (!missingCache.has(d.id)) missingCache.set(d.id, missingIngredients(d, have));
    return missingCache.get(d.id)!;
  };

  const checks: Record<RelaxKey, (d: DishDTO) => boolean> = {
    meals: (d) => req.meals.length === 0 || d.meals.some((m) => req.meals.includes(m)),
    categories: (d) => req.categories.length === 0 || req.categories.includes(d.category),
    maxTime: (d) => req.maxTime === null || d.cookTime <= req.maxTime,
    have: (d) => missing(d) !== null,
    light: (d) => !req.light || isLight(d),
    cheap: (d) => !req.cheap || d.priceLevel === 1,
    meat: (d) => req.meat === null || (req.meat === "with" ? isMeaty(d) : !isMeaty(d)),
    recent: (d) => {
      if (req.ignoreRecent) return true;
      const days = daysSince(ctx.lastCooked.get(d.id), ctx.now);
      return days === null || days >= NO_REPEAT_DAYS;
    },
  };
  const keys = Object.keys(checks) as RelaxKey[];
  const passes = (d: DishDTO, skip?: RelaxKey) => keys.every((k) => k === skip || checks[k](d));

  // 🚫 Yarmidan ko'pi yemaydigan ovqat hech qachon chiqmaydi
  const visible = all.filter((d) => !isExcludedByDislikes(d.id, ctx));
  const pool = visible.filter((d) => passes(d));

  if (pool.length > 0) {
    // Sessiyada ko'rsatilganlar qayta chiqmaydi — hammasi tugaguncha
    const exclude = new Set(req.exclude);
    let fresh = pool.filter((d) => !exclude.has(d.id));
    const cycled = fresh.length === 0;
    if (cycled) fresh = pool;
    // Hamma masalliqi bor ovqatlar birinchi navbatda
    const complete = fresh.filter((d) => missing(d)!.length === 0);
    const tier = complete.length > 0 ? complete : fresh;
    const dish = weightedPick(tier, (d) => dishWeight(d, ctx), rng);
    return {
      dish: {
        ...dish,
        missing: missing(dish)!,
        dislikedBy: ctx.dislikers?.get(dish.id) ?? [],
        wantedBy: ctx.wished?.get(dish.id) ?? [],
      },
      poolSize: fresh.length,
      cycled,
    };
  }

  // Hech narsa qolmadi — qaysi filtrni yumshatsa nechta ovqat chiqishini hisoblaymiz
  const active = keys.filter((k) => {
    switch (k) {
      case "meals":
        return req.meals.length > 0;
      case "categories":
        return req.categories.length > 0;
      case "maxTime":
        return req.maxTime !== null;
      case "have":
        return have.size > 0;
      case "light":
        return req.light;
      case "cheap":
        return req.cheap;
      case "meat":
        return req.meat !== null;
      case "recent":
        return !req.ignoreRecent;
    }
  });
  const suggestions = active
    .map((key) => ({ key, count: visible.filter((d) => passes(d, key)).length }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);
  return { dish: null, suggestions };
}

/**
 * Haftalik menyu: har kun uchun bittadan ovqat. Hafta ichida takrorlanmaydi (variantlar yetarli bo'lsa),
 * har kunning "kecha"si — oldingi kunning tanlovi (suyuq → quyuq almashinuvi hafta ichida ham ishlaydi).
 */
export function generateWeek(
  all: DishDTO[],
  req: PickRequest,
  ctx: PickContext,
  days: string[],
  rng: () => number = Math.random,
): { date: string; dish: PickedDish | null }[] {
  const exclude: number[] = [...req.exclude];
  let yesterday = ctx.yesterdayCategories;
  return days.map((date) => {
    const res = choose(all, { ...req, exclude }, { ...ctx, yesterdayCategories: yesterday }, rng);
    if (!res.dish) return { date, dish: null };
    exclude.push(res.dish.id);
    yesterday = new Set([res.dish.category]);
    return { date, dish: res.dish };
  });
}
