// Katalog seed mantig'i (CLI: prisma/seed.ts; testlar shuni to'g'ridan-to'g'ri chaqiradi).
//
// QOIDA — mavjud ma'lumotni QAYTA YOZMAYDI:
//  - yo'q taomni to'liq qo'shadi;
//  - bor taomda FAQAT bo'sh narsani to'ldiradi: mahal (hech biri belgilanmagan bo'lsa), masalliq teglari (bo'sh bo'lsa),
//    asosiy retsept (qatorlari yo'q bo'lsa). Nom, tur, vaqt, mavsum, narx, porsiya va tahrirlangan retseptlarga tegmaydi;
//  - oilalarning retsept nusxalari (override), tarix va belgilar umuman ko'rilmaydi.
// Hammasini qayta yozish faqat aniq so'ralganda: forceRecipes (faqat asosiy retseptlar).
import type { PrismaClient } from "@prisma/client";
import { DISHES, INGREDIENTS } from "./seed-data";
import { RECIPES, parseSeedRecipe } from "./recipes";
import { priceFor } from "./prices";

export type SeedStats = { ingredients: number; created: number; filled: number; recipes: number; total: number };

export async function seedCatalog(prisma: PrismaClient, opts: { forceRecipes?: boolean } = {}): Promise<SeedStats> {
  // Seed ma'lumotlari o'zaro mos bo'lishi shart
  const seedNames = new Set(DISHES.map((d) => d[0]));
  const missing = [...seedNames].filter((n) => !RECIPES[n]);
  const extra = Object.keys(RECIPES).filter((n) => !seedNames.has(n));
  if (missing.length || extra.length) throw new Error(`Retseptlar mos emas.\n  Retseptsiz: ${missing.join(", ")}\n  Ortiqcha: ${extra.join(", ")}`);

  const ingIds = new Map<string, number>();
  for (const [i, [name, emoji]] of INGREDIENTS.entries()) {
    const row = await prisma.ingredient.upsert({ where: { name }, update: {}, create: { name, emoji, sort: i } });
    ingIds.set(name, row.id);
  }

  let created = 0;
  let filled = 0;
  for (const [name, category, meals, cookTime, season, ings] of DISHES) {
    const tags = ings.split(",").map((s) => s.trim());
    const ids = tags.map((n) => {
      const id = ingIds.get(n);
      if (!id) throw new Error(`"${name}": noma'lum masalliq "${n}"`);
      return { id };
    });
    const mealFlags = { forBreakfast: meals.includes("n"), forLunch: meals.includes("t"), forDinner: meals.includes("k") };
    // Katalog taomi: groupId = null (compound unique'da null ishlamaydi — findFirst)
    const existing = await prisma.dish.findFirst({ where: { name, groupId: null }, include: { _count: { select: { ingredients: true } } } });
    if (!existing) {
      await prisma.dish.create({
        data: { name, groupId: null, category, cookTime, season, priceLevel: priceFor(name, tags), ...mealFlags, ingredients: { connect: ids } },
      });
      created++;
      continue;
    }
    const patch: Record<string, unknown> = {};
    if (!existing.forBreakfast && !existing.forLunch && !existing.forDinner) Object.assign(patch, mealFlags);
    if (existing._count.ingredients === 0) patch.ingredients = { connect: ids };
    if (Object.keys(patch).length) {
      await prisma.dish.update({ where: { id: existing.id }, data: patch });
      filled++;
    }
  }

  // ---- Retseptlar: faqat ASOSIY (groupId = null) va faqat bo'sh bo'lsa ----
  let recipes = 0;
  for (const [name, raw] of Object.entries(RECIPES)) {
    const dish = await prisma.dish.findFirst({ where: { name, groupId: null } });
    if (!dish) continue;
    const base = { dishId: dish.id, groupId: null };
    const [nItems, nSteps] = await Promise.all([prisma.recipeIngredient.count({ where: base }), prisma.recipeStep.count({ where: base })]);
    if (!opts.forceRecipes && (nItems > 0 || nSteps > 0)) continue;
    const r = parseSeedRecipe(raw);
    await prisma.$transaction([
      prisma.recipeIngredient.deleteMany({ where: base }),
      prisma.recipeStep.deleteMany({ where: base }),
      prisma.dish.update({ where: { id: dish.id }, data: { servings: r.servings } }),
      prisma.recipeIngredient.createMany({ data: r.items.map((it, position) => ({ ...base, position, ...it })) }),
      prisma.recipeStep.createMany({ data: r.steps.map((st, position) => ({ ...base, position, ...st })) }),
    ]);
    recipes++;
  }

  return { ingredients: INGREDIENTS.length, created, filled, recipes, total: await prisma.dish.count() };
}
