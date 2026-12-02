// Server va client ikkalasida ishlatiladigan umumiy qiymatlar

export const CATEGORIES = [
  { key: "suyuq", label: "Suyuq", emoji: "🍲" },
  { key: "quyuq", label: "Quyuq", emoji: "🍛" },
  { key: "xamirli", label: "Xamirli", emoji: "🥟" },
  { key: "salat", label: "Salat", emoji: "🥗" },
] as const;

export const MEALS = [
  { key: "nonushta", label: "Nonushta", emoji: "🌅" },
  { key: "tushlik", label: "Tushlik", emoji: "☀️" },
  { key: "kechki", label: "Kechki", emoji: "🌙" },
] as const;

export const SEASONS = [
  { key: "hamma", label: "Hamma vaqt", emoji: "🗓️" },
  { key: "qish", label: "Qish", emoji: "❄️" },
  { key: "yoz", label: "Yoz", emoji: "☀️" },
] as const;

export const TIME_OPTIONS = [15, 30, 60, 90] as const;

/** Narx darajasi: 1 arzon, 2 o'rtacha, 3 qimmat */
export const PRICES = [
  { level: 1, label: "Arzon", emoji: "💰" },
  { level: 2, label: "O'rtacha", emoji: "💰💰" },
  { level: 3, label: "Qimmat", emoji: "💰💰💰" },
] as const;
export type PriceLevel = 1 | 2 | 3;
export const priceOf = (level: number) => PRICES.find((p) => p.level === level) ?? PRICES[1];
/** ⚡ Tez filtri */
export const QUICK_TIME = 30;

export const NO_REPEAT_DAYS = 7;
export const TIMEZONE = "Asia/Tashkent";

/** 🥩 Go'shtli / 🌱 Go'shtsiz filtrlari shu masalliqlarga qaraydi */
export const MEAT_INGREDIENTS = ["go'sht", "tovuq", "baliq", "kolbasa"];

export type CategoryKey = (typeof CATEGORIES)[number]["key"];
export type MealKey = (typeof MEALS)[number]["key"];
export type SeasonKey = (typeof SEASONS)[number]["key"];

export const categoryOf = (key: string) => CATEGORIES.find((c) => c.key === key);
export const seasonOf = (key: string) => SEASONS.find((s) => s.key === key);
export const mealOf = (key: string) => MEALS.find((m) => m.key === key);

/** Toshkent vaqti bo'yicha oy (1–12) */
export function monthInTashkent(date = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, month: "numeric" }).format(date));
}

/** dekabr–fevral = qish, iyun–avgust = yoz, bahor/kuz = null */
export function currentSeason(date = new Date()): "qish" | "yoz" | null {
  const m = monthInTashkent(date);
  if (m === 12 || m <= 2) return "qish";
  if (m >= 6 && m <= 8) return "yoz";
  return null;
}

export type IngredientDTO = { id: number; name: string; emoji: string };

export type DishDTO = {
  id: number;
  name: string;
  category: CategoryKey;
  cookTime: number;
  season: SeasonKey;
  meals: MealKey[];
  /** ❤️ — MENING belgim */
  isFavorite: boolean;
  /** 🚫 — MENING belgim */
  isHidden: boolean;
  /** "Tekshirildi" — oila bo'yicha */
  isVerified: boolean;
  /** Oilaning o'z taomi (aks holda umumiy katalogdan) */
  isOwn: boolean;
  /** Katalog taomining retsepti shu oila uchun o'zgartirilgan */
  hasOverride: boolean;
  /** Retsept necha kishilik */
  servings: number;
  /** 1 arzon, 2 o'rtacha, 3 qimmat */
  priceLevel: PriceLevel;
  ingredients: IngredientDTO[];
};

export type RecipeDTO = {
  dish: DishDTO;
  /** Miqdorlar necha kishilik asosda yozilgan */
  servings: number;
  items: { id: number; name: string; amount: number | null; unit: string }[];
  steps: { id: number; text: string; minutes: number | null }[];
  /** Hozirgi retsept oilaning o'zgartirgan nusxasi */
  isOverride: boolean;
};

/** Random natijasidagi ovqat */
export type PickedDish = DishDTO & {
  /** "Uyda nima bor?" bo'yicha yetishmaydigan masalliq */
  missing: IngredientDTO[];
  /** "⚠️ Sardor yemaydi" */
  dislikedBy: string[];
  /** Kim xohlagan */
  wantedBy: string[];
};
/** Go'sht, tovuq, baliq yoki kolbasa bor */
export function isMeaty(d: Pick<DishDTO, "ingredients">) {
  return d.ingredients.some((i) => MEAT_INGREDIENTS.includes(i.name));
}

/**
 * 🥗 Yengil: xamirli emas, qizil go'sht va guruch yo'q.
 * (salatlar, tovuq/baliqli sho'rvalar, tuxumli taomlar va h.k.)
 */
export function isLight(d: Pick<DishDTO, "ingredients" | "category">) {
  return d.category !== "xamirli" && !d.ingredients.some((i) => i.name === "go'sht" || i.name === "guruch");
}

// ---------------- 7-bosqich: dasturxon qo'shimchalari ----------------
/** Ichimlik / meva / desert — Dish.category shu qiymatlarni oladi. Asosiy random, haftalik menyu va filtrlarga KIRMAYDI. */
export const EXTRA_KINDS = [
  { key: "ichimlik", label: "Ichimlik", emoji: "🍵", field: "drinkId" },
  { key: "meva", label: "Meva", emoji: "🍎", field: "fruitId" },
  { key: "desert", label: "Desert", emoji: "🍨", field: "dessertId" },
] as const;
export type ExtraKind = (typeof EXTRA_KINDS)[number]["key"];
export const EXTRA_KEYS: string[] = EXTRA_KINDS.map((k) => k.key);
export const isExtraCategory = (category: string): category is ExtraKind => EXTRA_KEYS.includes(category);
export const extraKindOf = (key: string) => EXTRA_KINDS.find((k) => k.key === key);
