// Seed: masalliqlar va ovqatlarni bazaga yozadi.
// Qayta ishga tushirsa xavfsiz (upsert) — tarixga tegmaydi,
// foydalanuvchi qo'shgan ovqatlarni o'chirmaydi.
import { PrismaClient } from "@prisma/client";
import { DISHES, INGREDIENTS } from "./seed-data";
import { RECIPES, parseSeedRecipe } from "./recipes";

const prisma = new PrismaClient();

async function main() {
  const ingIds = new Map<string, number>();
  for (const [i, [name, emoji]] of INGREDIENTS.entries()) {
    const row = await prisma.ingredient.upsert({
      where: { name },
      update: { emoji, sort: i },
      create: { name, emoji, sort: i },
    });
    ingIds.set(name, row.id);
  }

  for (const [name, category, meals, cookTime, season, ings] of DISHES) {
    const ids = ings.split(",").map((n) => {
      const id = ingIds.get(n.trim());
      if (!id) throw new Error(`"${name}": noma'lum masalliq "${n}"`);
      return { id };
    });
    const data = {
      category,
      cookTime,
      season,
      forBreakfast: meals.includes("n"),
      forLunch: meals.includes("t"),
      forDinner: meals.includes("k"),
    };
    await prisma.dish.upsert({
      where: { name },
      update: { ...data, ingredients: { set: ids } },
      create: { name, ...data, ingredients: { connect: ids } },
    });
  }

  // ---- Retseptlar ----
  // Faqat retsepti bo'sh taomlarga yoziladi (foydalanuvchi tahrirlari saqlanadi).
  // Hammasini qayta yozish:  npm run db:seed -- --force-recipes
  const force = process.argv.includes("--force-recipes");
  const names = new Set(DISHES.map((d) => d[0]));
  const missing = [...names].filter((n) => !RECIPES[n]);
  const extra = Object.keys(RECIPES).filter((n) => !names.has(n));
  if (missing.length || extra.length)
    throw new Error(`Retseptlar mos emas.\n  Retseptsiz: ${missing.join(", ")}\n  Ortiqcha: ${extra.join(", ")}`);

  let written = 0;
  for (const [name, raw] of Object.entries(RECIPES)) {
    const r = parseSeedRecipe(raw);
    const dish = await prisma.dish.findUnique({
      where: { name },
      include: { _count: { select: { recipeItems: true, steps: true } } },
    });
    if (!dish) continue;
    if (!force && (dish._count.recipeItems > 0 || dish._count.steps > 0)) continue;
    await prisma.$transaction([
      prisma.recipeIngredient.deleteMany({ where: { dishId: dish.id } }),
      prisma.recipeStep.deleteMany({ where: { dishId: dish.id } }),
      prisma.dish.update({ where: { id: dish.id }, data: { servings: r.servings } }),
      prisma.recipeIngredient.createMany({ data: r.items.map((it, position) => ({ dishId: dish.id, position, ...it })) }),
      prisma.recipeStep.createMany({ data: r.steps.map((st, position) => ({ dishId: dish.id, position, ...st })) }),
    ]);
    written++;
  }

  const count = await prisma.dish.count();
  console.log(
    `✓ ${INGREDIENTS.length} masalliq, ${DISHES.length} seed ovqat, ${written} ta retsept yozildi${force ? " (majburan)" : ""}. Bazada jami: ${count} ovqat.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
