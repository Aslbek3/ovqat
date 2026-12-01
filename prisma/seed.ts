// Seed: masalliqlar va ovqatlarni bazaga yozadi.
// Qayta ishga tushirsa xavfsiz (upsert) — tarixga tegmaydi,
// foydalanuvchi qo'shgan ovqatlarni o'chirmaydi.
import { PrismaClient } from "@prisma/client";
import { DISHES, INGREDIENTS } from "./seed-data";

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

  const count = await prisma.dish.count();
  console.log(`✓ ${INGREDIENTS.length} masalliq, ${DISHES.length} seed ovqat. Bazada jami: ${count} ovqat.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
