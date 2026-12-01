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

export const NO_REPEAT_DAYS = 7;
export const TIMEZONE = "Asia/Tashkent";

export type CategoryKey = (typeof CATEGORIES)[number]["key"];
export type MealKey = (typeof MEALS)[number]["key"];
export type SeasonKey = (typeof SEASONS)[number]["key"];

export const categoryOf = (key: string) => CATEGORIES.find((c) => c.key === key);
export const seasonOf = (key: string) => SEASONS.find((s) => s.key === key);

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

/**
 * Qishda "yoz" taomlari, yozda "qish" taomlari chiqmaydi.
 * Bahor va kuzda (oraliq oylar) hammasi chiqadi.
 */
export function seasonAllows(dishSeason: string, now: "qish" | "yoz" | null): boolean {
  if (dishSeason === "hamma" || now === null) return true;
  return dishSeason === now;
}

export type DishDTO = {
  id: number;
  name: string;
  category: CategoryKey;
  cookTime: number;
  season: SeasonKey;
  meals: MealKey[];
  ingredients: { id: number; name: string; emoji: string }[];
};

export type IngredientDTO = { id: number; name: string; emoji: string };

export type HistoryDTO = {
  id: number;
  dishId: number | null;
  dishName: string;
  cookedAt: string;
};
