// Seed mavjud katalog ma'lumotini QAYTA YOZMASLIGI kerak:  npm test
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { DISHES } from "../prisma/seed-data";
import { createTestDb } from "./helpers/db";

type Prisma = typeof import("../lib/db").prisma;
let prisma: Prisma;
let db: ReturnType<typeof createTestDb>;
let seedCatalog: typeof import("../prisma/seed-lib").seedCatalog;

const dish = (name: string) => prisma.dish.findFirstOrThrow({ where: { name, groupId: null }, include: { ingredients: true } });
const baseSteps = async (dishId: number) => (await prisma.recipeStep.findMany({ where: { dishId, groupId: null }, orderBy: { position: "asc" } })).map((s) => s.text);

before(async () => {
  db = createTestDb();
  prisma = (await import("../lib/db")).prisma;
  ({ seedCatalog } = await import("../prisma/seed-lib"));
});
after(async () => {
  await prisma.$disconnect();
  db.cleanup();
});

describe("seed: mavjud katalogni qayta yozmaydi", () => {
  test("bo'sh bazada hamma narsa qo'shiladi (107 taom, 107 retsept, narx darajalari)", async () => {
    const s = await seedCatalog(prisma);
    assert.equal(s.created, DISHES.length);
    assert.equal(s.recipes, DISHES.length);
    assert.equal(s.total, DISHES.length);
    const osh = await dish("Osh (palov)");
    assert.equal(osh.priceLevel, 3);
    assert.ok(osh.ingredients.length > 0 && (await baseSteps(osh.id)).length >= 4);
  });

  test("ikkinchi marta ishga tushirsa — hech narsa o'zgarmaydi", async () => {
    const s = await seedCatalog(prisma);
    assert.deepEqual([s.created, s.filled, s.recipes, s.total], [0, 0, 0, DISHES.length]);
  });

  test("qo'lda o'zgartirilgan narx, vaqt, tur, mavsum va retsept saqlanadi; oila override'lari va o'z taomlar tegilmaydi", async () => {
    const mastava = await dish("Mastava");
    await prisma.dish.update({ where: { id: mastava.id }, data: { priceLevel: 1, cookTime: 5, category: "salat", season: "yoz", servings: 9 } });
    const osh = await dish("Osh (palov)");
    await prisma.recipeStep.deleteMany({ where: { dishId: osh.id, groupId: null } });
    await prisma.recipeStep.create({ data: { dishId: osh.id, groupId: null, position: 0, text: "Mening usulim" } });
    await prisma.recipeIngredient.update({ where: { id: (await prisma.recipeIngredient.findFirstOrThrow({ where: { dishId: osh.id, groupId: null } })).id }, data: { amount: 999 } });
    const group = await prisma.group.create({ data: { name: "Oila", code: "ABC234" } });
    const borsh = await dish("Borsh");
    await prisma.recipeStep.create({ data: { dishId: borsh.id, groupId: group.id, position: 0, text: "Oila nusxasi" } });
    const own = await prisma.dish.create({ data: { name: "Buvimning oshi", groupId: group.id, category: "quyuq", cookTime: 90, forLunch: true } });
    const custom = await prisma.dish.create({ data: { name: "Katalogga qo'shilgan", groupId: null, category: "salat", cookTime: 7, forDinner: true, priceLevel: 3 } });

    const s = await seedCatalog(prisma);
    assert.deepEqual([s.created, s.filled, s.recipes], [0, 0, 0]);

    const m2 = await dish("Mastava");
    assert.deepEqual([m2.priceLevel, m2.cookTime, m2.category, m2.season, m2.servings], [1, 5, "salat", "yoz", 9]);
    assert.deepEqual(await baseSteps(osh.id), ["Mening usulim"]);
    assert.equal((await prisma.recipeIngredient.findFirstOrThrow({ where: { dishId: osh.id, groupId: null }, orderBy: { position: "asc" } })).amount, 999);
    assert.deepEqual((await prisma.recipeStep.findMany({ where: { dishId: borsh.id, groupId: group.id } })).map((x) => x.text), ["Oila nusxasi"]);
    assert.equal((await prisma.dish.findUniqueOrThrow({ where: { id: own.id } })).cookTime, 90);
    const c2 = await prisma.dish.findUniqueOrThrow({ where: { id: custom.id } });
    assert.deepEqual([c2.cookTime, c2.priceLevel], [7, 3]);
    assert.equal(await prisma.dish.count(), DISHES.length + 2);
  });

  test("o'chirilgan taom qaytadan qo'shiladi (faqat u), boshqalar tegilmaydi", async () => {
    const omlet = await dish("Omlet");
    await prisma.dish.delete({ where: { id: omlet.id } });
    const s = await seedCatalog(prisma);
    assert.deepEqual([s.created, s.filled, s.recipes], [1, 0, 1]);
    const back = await dish("Omlet");
    assert.equal(back.priceLevel, 1);
    assert.ok((await baseSteps(back.id)).length >= 4);
    assert.equal((await dish("Mastava")).cookTime, 5);
  });

  test("faqat BO'SH maydonlar to'ldiriladi: mahal belgilanmagan va masalliq teglari yo'q taomlar", async () => {
    const k = await dish("Kolbasali tuxum");
    await prisma.dish.update({ where: { id: k.id }, data: { forBreakfast: false, forLunch: false, forDinner: false, cookTime: 99, priceLevel: 3, ingredients: { set: [] } } });
    const p = await dish("Pomidorli tuxum");
    await prisma.recipeStep.deleteMany({ where: { dishId: p.id, groupId: null } });
    await prisma.recipeIngredient.deleteMany({ where: { dishId: p.id, groupId: null } });

    const s = await seedCatalog(prisma);
    assert.deepEqual([s.created, s.filled, s.recipes], [0, 1, 1]);
    const k2 = await dish("Kolbasali tuxum");
    assert.ok(k2.forBreakfast && k2.ingredients.length === 2, "mahal va teglar to'ldirildi");
    assert.deepEqual([k2.cookTime, k2.priceLevel], [99, 3], "lekin vaqt va narx qayta yozilmadi");
    assert.ok((await baseSteps(p.id)).length >= 4, "bo'sh retsept to'ldirildi");

    const again = await seedCatalog(prisma);
    assert.deepEqual([again.created, again.filled, again.recipes], [0, 0, 0]);
  });

  test("forceRecipes — faqat ASOSIY retseptlarni qayta yozadi (oila nusxalari saqlanadi)", async () => {
    const s = await seedCatalog(prisma, { forceRecipes: true });
    assert.equal(s.recipes, DISHES.length);
    assert.ok((await baseSteps((await dish("Osh (palov)")).id)).length >= 4);
    assert.equal(await prisma.recipeStep.count({ where: { groupId: { not: null } } }), 1, "oila nusxasi saqlandi");
    assert.equal((await dish("Mastava")).cookTime, 5, "retseptdan boshqa maydonlarga tegilmadi");
  });
});
