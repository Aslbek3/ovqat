// 7-bosqich: dasturxon qo'shimchalari (ichimlik/meva/desert) katalogini qo'shadi.
// CLI: npm run db:seed-extras   (prisma/seed.ts ham oxirida shuni chaqiradi)
// QOIDA: faqat YO'Q qo'shimchalarni qo'shadi (nom + tur bo'yicha, groupId = null). Mavjud qatorlarga
// (tahrirlangan ham) va asosiy taomlarga TEGMAYDI. Qayta ishga tushirsa — hech narsa o'zgarmaydi.
import type { PrismaClient } from "@prisma/client";
import { EXTRAS } from "./extras-data";

export type ExtrasSeedStats = { created: number; recipeRows: number; total: number };

export async function seedExtras(prisma: PrismaClient): Promise<ExtrasSeedStats> {
  let created = 0;
  let recipeRows = 0;
  for (const e of EXTRAS) {
    const existing = await prisma.dish.findFirst({ where: { name: e.name, category: e.kind, groupId: null }, select: { id: true } });
    if (existing) continue;
    // Shu nomli (boshqa turdagi) katalog taomi bo'lsa — unikal cheklov buzilmasligi uchun o'tkazib yuboramiz
    const clash = await prisma.dish.findFirst({ where: { name: e.name, groupId: null }, select: { id: true } });
    if (clash) continue;
    const dish = await prisma.dish.create({
      data: {
        name: e.name,
        groupId: null,
        category: e.kind,
        cookTime: e.cookTime,
        season: e.season,
        priceLevel: e.priceLevel,
        emoji: e.emoji,
        forBreakfast: true,
        forLunch: true,
        forDinner: true,
      },
    });
    created++;
    const items = e.ingredients ?? [];
    if (items.length) {
      await prisma.recipeIngredient.createMany({
        data: items.map((it, position) => ({ dishId: dish.id, groupId: null, position, name: it.name, amount: it.amount, unit: it.unit })),
      });
      recipeRows += items.length;
    }
  }
  const total = await prisma.dish.count({ where: { groupId: null, category: { in: ["ichimlik", "meva", "desert"] } } });
  return { created, recipeRows, total };
}

// CLI: tsx prisma/seed-extras.ts
const isMain = typeof process.argv[1] === "string" && /seed-extras\.[cm]?[jt]s$/.test(process.argv[1].replaceAll("\\", "/"));
if (isMain) {
  void (async () => {
    const { PrismaClient } = await import("@prisma/client");
    const prisma = new PrismaClient();
    try {
      const s = await seedExtras(prisma);
      console.log(`✓ Qo'shimchalar: ${s.created} ta yangi, ${s.recipeRows} ta masalliq qatori. Katalogda jami: ${s.total} ta qo'shimcha.`);
    } catch (e) {
      console.error(e);
      process.exitCode = 1;
    } finally {
      await prisma.$disconnect();
    }
  })();
}
