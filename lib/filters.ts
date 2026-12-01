// Bosh sahifa filtrlari va sessiya holati (sof funksiyalar — test qilinadi)
import { MEALS, type MealKey } from "./constants";
import { dayKey, mealNow } from "./dates";

export type Filters = {
  meals: string[];
  categories: string[];
  maxTime: number | null;
  have: number[];
  light: boolean;
  cheap: boolean;
  meat: "with" | "without" | null;
};

export const EMPTY_FILTERS: Filters = { meals: [], categories: [], maxTime: null, have: [], light: false, cheap: false, meat: null };

/**
 * Bir kunlik sessiya: filtrlar, "Boshqasi" bilan ko'rsatilganlar, takrorlanmaslik o'chirilganmi.
 * Ertasi kuni hammasi tozalanadi. Mahal vaqt oralig'i o'zgarsa (masalan tushlikdan kechkiga),
 * mahal filtri avtomatik yangilanadi.
 */
export type SessionState = {
  day: string;
  slot: MealKey;
  filters: Filters;
  exclude: number[];
  ignoreRecent: boolean;
};

export const SESSION_KEY = "ovqat-tanla:session";

export function freshSession(now: Date): SessionState {
  const slot = mealNow(now);
  return { day: dayKey(now), slot, filters: { ...EMPTY_FILTERS, meals: [slot] }, exclude: [], ignoreRecent: false };
}

const isNumArr = (v: unknown): v is number[] => Array.isArray(v) && v.every((x) => typeof x === "number");
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

function sanitizeFilters(v: unknown): Filters | null {
  if (!v || typeof v !== "object") return null;
  const f = v as Record<string, unknown>;
  if (!isStrArr(f.meals) || !isStrArr(f.categories) || !isNumArr(f.have)) return null;
  return {
    meals: f.meals,
    categories: f.categories,
    maxTime: typeof f.maxTime === "number" ? f.maxTime : null,
    have: f.have,
    light: f.light === true,
    cheap: f.cheap === true,
    meat: f.meat === "with" || f.meat === "without" ? f.meat : null,
  };
}

export function restoreSession(saved: unknown, now: Date): SessionState {
  const fresh = freshSession(now);
  if (!saved || typeof saved !== "object") return fresh;
  const s = saved as Record<string, unknown>;
  const filters = sanitizeFilters(s.filters);
  if (s.day !== fresh.day || !filters) return fresh;
  const state: SessionState = {
    day: fresh.day,
    slot: MEALS.some((m) => m.key === s.slot) ? (s.slot as MealKey) : fresh.slot,
    filters,
    exclude: isNumArr(s.exclude) ? s.exclude : [],
    ignoreRecent: s.ignoreRecent === true,
  };
  if (state.slot !== fresh.slot) {
    state.slot = fresh.slot;
    state.filters = { ...state.filters, meals: [fresh.slot] };
  }
  return state;
}

export function isEmptyFilters(f: Filters) {
  return (
    f.meals.length === 0 &&
    f.categories.length === 0 &&
    f.maxTime === null &&
    f.have.length === 0 &&
    !f.light &&
    !f.cheap &&
    f.meat === null
  );
}
