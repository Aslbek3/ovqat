import type { Dish, Ingredient } from "@prisma/client";
import { prisma } from "./db";
import {
  CATEGORIES,
  MEALS,
  SEASONS,
  type CategoryKey,
  type DishDTO,
  type MealKey,
  type SeasonKey,
} from "./constants";

type DishWithIngs = Dish & { ingredients: Ingredient[] };

export function toDTO(d: DishWithIngs): DishDTO {
  const meals: MealKey[] = [];
  if (d.forBreakfast) meals.push("nonushta");
  if (d.forLunch) meals.push("tushlik");
  if (d.forDinner) meals.push("kechki");
  return {
    id: d.id,
    name: d.name,
    category: d.category as CategoryKey,
    cookTime: d.cookTime,
    season: d.season as SeasonKey,
    meals,
    isFavorite: d.isFavorite,
    isHidden: d.isHidden,
    isVerified: d.isVerified,
    ingredients: [...d.ingredients]
      .sort((a, b) => a.sort - b.sort)
      .map((i) => ({ id: i.id, name: i.name, emoji: i.emoji })),
  };
}

export async function getAllDishes(): Promise<DishDTO[]> {
  const rows = await prisma.dish.findMany({ include: { ingredients: true }, orderBy: { name: "asc" } });
  return rows.map(toDTO);
}

/** Forma ma'lumotini tekshiradi. Xato bo'lsa — o'zbekcha matn qaytaradi. */
export function parseDishInput(body: unknown):
  | { ok: true; data: { name: string; category: string; cookTime: number; season: string; meals: string[]; ingredientIds: number[] } }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Noto'g'ri so'rov" };
  const b = body as Record<string, unknown>;

  const name = typeof b.name === "string" ? b.name.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2 || name.length > 60) return { ok: false, error: "Nomi 2–60 belgi bo'lsin" };

  const category = String(b.category ?? "");
  if (!CATEGORIES.some((c) => c.key === category)) return { ok: false, error: "Turini tanlang" };

  const season = String(b.season ?? "hamma");
  if (!SEASONS.some((s) => s.key === season)) return { ok: false, error: "Mavsum noto'g'ri" };

  const cookTime = Number(b.cookTime);
  if (!Number.isInteger(cookTime) || cookTime < 1 || cookTime > 600)
    return { ok: false, error: "Vaqt 1–600 daqiqa oralig'ida bo'lsin" };

  const meals = Array.isArray(b.meals) ? b.meals.map(String).filter((m) => MEALS.some((x) => x.key === m)) : [];
  if (meals.length === 0) return { ok: false, error: "Kamida bitta mahalni tanlang" };

  const ingredientIds = Array.isArray(b.ingredientIds)
    ? [...new Set(b.ingredientIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
    : [];

  return { ok: true, data: { name, category, cookTime, season, meals, ingredientIds } };
}

type Flags = { isFavorite?: boolean; isHidden?: boolean; isVerified?: boolean };

/** ❤️ / 🚫 / ✅ belgilari (PATCH va forma uchun). Berilmagan maydon o'zgarmaydi. */
export function parseFlags(body: unknown): Flags {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const out: Flags = {};
  if (typeof b.isFavorite === "boolean") out.isFavorite = b.isFavorite;
  if (typeof b.isHidden === "boolean") out.isHidden = b.isHidden;
  if (typeof b.isVerified === "boolean") out.isVerified = b.isVerified;
  return out;
}

export function mealFlags(meals: string[]) {
  return {
    forBreakfast: meals.includes("nonushta"),
    forLunch: meals.includes("tushlik"),
    forDinner: meals.includes("kechki"),
  };
}

export function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002";
}

export function isNotFound(e: unknown) {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2025";
}
