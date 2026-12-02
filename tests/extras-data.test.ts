// Qo'shimchalar katalogi (ichimlik/meva/desert) va seedExtras:  npm test
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { EXTRAS } from "../prisma/extras-data";
import { EXTRA_KINDS, SEASONS } from "../lib/constants";
import { UNITS } from "../lib/recipe";
import { createTestDb } from "./helpers/db";

type Prisma = typeof import("../lib/db").prisma;
let prisma: Prisma;
let db: ReturnType<typeof createTestDb>;
let seedExtras: typeof import("../prisma/seed-extras").seedExtras;

before(async () => {
  db = createTestDb();
  prisma = (await import("../lib/db")).prisma;
  ({ seedExtras } = await import("../prisma/seed-extras"));
});
after(async () => {
  await prisma.$disconnect();
  db.cleanup();
});

describe("extras-data", () => {
  test("har turda kamida 15 ta", () => {
    for (const k of EXTRA_KINDS) assert.ok(EXTRAS.filter((e) => e.kind === k.key).length >= 15, k.key);
  });

  test("nomlar noyob, maydonlar to'g'ri, birliklar ruxsat etilgan", () => {
    const names = new Set<string>();
    for (const e of EXTRAS) {
      assert.ok(!names.has(e.name), `takror: ${e.name}`);
      names.add(e.name);
      assert.ok(EXTRA_KINDS.some((k) => k.key === e.kind));
      assert.ok(SEASONS.some((s) => s.key === e.season), e.name);
      assert.ok([1, 2, 3].includes(e.priceLevel), e.name);
      assert.ok(Number.isInteger(e.cookTime) && e.cookTime >= 1 && e.cookTime <= 90, e.name);
      assert.ok(e.emoji.length > 0, e.name);
      for (const it of e.ingredients ?? []) {
        assert.ok((UNITS as readonly string[]).includes(it.unit), `${e.name}: ${it.unit}`);
        assert.ok(it.name.length > 0);
        if (it.unit !== "ta'bga ko'ra") assert.ok(it.amount !== null && it.amount > 0, `${e.name}: ${it.name}`);
      }
    }
  });

  test("mavsumli mevalar", () => {
    const by = (n: string) => EXTRAS.find((e) => e.name === n)!;
    for (const n of ["Tarvuz", "Qovun", "O'rik"]) assert.equal(by(n).season, "yoz", n);
    for (const n of ["Xurmo", "Anor", "Mandarin"]) assert.equal(by(n).season, "qish", n);
  });
});

describe("seedExtras", () => {
  test("bo'sh bazaga hammasini qo'shadi (groupId null), masalliqlar bilan", async () => {
    const s = await seedExtras(prisma);
    assert.equal(s.created, EXTRAS.length);
    assert.equal(s.total, EXTRAS.length);
    const choy = await prisma.dish.findFirstOrThrow({ where: { name: "Limonli choy", groupId: null } });
    assert.equal(choy.category, "ichimlik");
    assert.equal(choy.emoji, "🍋");
    const rows = await prisma.recipeIngredient.findMany({ where: { dishId: choy.id, groupId: null } });
    assert.ok(rows.length >= 2);
  });

  test("ikkinchi marta — hech narsa o'zgarmaydi", async () => {
    const before = await prisma.recipeIngredient.count();
    const s = await seedExtras(prisma);
    assert.equal(s.created, 0);
    assert.equal(s.recipeRows, 0);
    assert.equal(await prisma.recipeIngredient.count(), before);
    assert.equal(await prisma.dish.count(), EXTRAS.length);
  });

  test("tahrirlangan qatorni qayta yozmaydi; o'chirilganini qaytaradi; asosiy taomga tegmaydi", async () => {
    const olma = await prisma.dish.findFirstOrThrow({ where: { name: "Olma", groupId: null } });
    await prisma.dish.update({ where: { id: olma.id }, data: { priceLevel: 3, season: "qish", cookTime: 44, emoji: "X" } });
    await prisma.recipeIngredient.deleteMany({ where: { dishId: olma.id } });
    const main = await prisma.dish.create({ data: { name: "Mening ovqatim", category: "quyuq", cookTime: 30, priceLevel: 1 } });
    const gone = await prisma.dish.findFirstOrThrow({ where: { name: "Mors", groupId: null } });
    await prisma.dish.delete({ where: { id: gone.id } });

    const s = await seedExtras(prisma);
    assert.equal(s.created, 1);

    const o2 = await prisma.dish.findUniqueOrThrow({ where: { id: olma.id } });
    assert.deepEqual([o2.priceLevel, o2.season, o2.cookTime, o2.emoji], [3, "qish", 44, "X"]);
    assert.equal(await prisma.recipeIngredient.count({ where: { dishId: olma.id } }), 0, "retsept qayta yozilmaydi");
    const m2 = await prisma.dish.findUniqueOrThrow({ where: { id: main.id } });
    assert.deepEqual([m2.name, m2.priceLevel, m2.category], ["Mening ovqatim", 1, "quyuq"]);
    assert.ok(await prisma.dish.findFirst({ where: { name: "Mors", groupId: null } }));
  });
});
