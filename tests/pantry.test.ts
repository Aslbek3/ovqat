// Uydagi mahsulotlar: teglarga moslash, "Olindi" → avtomatik qo'shish, "Ovqat tayyor" → olib tashlash taklifi:  npm test
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { HttpError } from "../lib/auth";
import { tagsForItem } from "../lib/pantry";
import { choose, type PickContext, type PickRequest } from "../lib/pick-core";
import { addDays, dayKey } from "../lib/dates";
import { createTestDb, toActor } from "./helpers/db";

const TAGS = ["go'sht", "guruch", "un", "sut", "kolbasa", "makaron", "ko'kat", "qalampir", "tuxum"].map((name, i) => ({ id: i + 1, name }));
const names = (ids: number[]) => ids.map((id) => TAGS.find((t) => t.id === id)!.name).sort();

describe("bozorlik masalliqini teglarga moslash", () => {
  test("nomlar, qavslar va sinonimlar", () => {
    assert.deepEqual(names(tagsForItem("Mol go'shti", TAGS)), ["go'sht"]);
    assert.deepEqual(names(tagsForItem("Qo'y go'shti (qovurg'ali)", TAGS)), ["go'sht"]);
    assert.deepEqual(names(tagsForItem("Mol qiymasi", TAGS)), ["go'sht"]);
    assert.deepEqual(names(tagsForItem("Guruch (devzira yoki lazer)", TAGS)), ["guruch"]);
    assert.deepEqual(names(tagsForItem("Bulg'or qalampiri", TAGS)), ["qalampir"]);
    assert.deepEqual(names(tagsForItem("Sut (yoki qaymoq)", TAGS)), ["sut"]);
    assert.deepEqual(names(tagsForItem("Spagetti", TAGS)), ["makaron"]);
    assert.deepEqual(names(tagsForItem("Sosiska", TAGS)), ["kolbasa"]);
    assert.deepEqual(names(tagsForItem("Ko'kat (shivit, kashnich)", TAGS)), ["ko'kat"]);
    assert.deepEqual(names(tagsForItem("Tuxum", TAGS)), ["tuxum"]);
  });

  test("qisqa teglar (un, sut) faqat to'liq so'z bo'lib mos keladi; tegsiz mahsulot hech nimaga mos emas", () => {
    assert.deepEqual(names(tagsForItem("Un", TAGS)), ["un"]);
    assert.deepEqual(tagsForItem("Unvon", TAGS), []);
    assert.deepEqual(tagsForItem("Sutchi", TAGS), []);
    assert.deepEqual(tagsForItem("Piyoz", TAGS), []);
    assert.deepEqual(tagsForItem("Zira", TAGS), []);
  });
});

type Prisma = typeof import("../lib/db").prisma;
let prisma: Prisma;
let db: ReturnType<typeof createTestDb>;
let groups: typeof import("../lib/services/groups");
let shopping: typeof import("../lib/services/shopping");
let plans: typeof import("../lib/services/plans");
let pantry: typeof import("../lib/services/pantry");
let cook: ReturnType<typeof toActor>, member: ReturnType<typeof toActor>, cookB: ReturnType<typeof toActor>;
let osh: { id: number };
let tagId: Record<string, number>;
const today = dayKey(new Date());
const status = (n: number) => (e: unknown) => e instanceof HttpError && e.status === n;

before(async () => {
  db = createTestDb();
  prisma = (await import("../lib/db")).prisma;
  groups = await import("../lib/services/groups");
  shopping = await import("../lib/services/shopping");
  plans = await import("../lib/services/plans");
  pantry = await import("../lib/services/pantry");
  tagId = {};
  for (const [i, t] of TAGS.entries()) tagId[t.name] = (await prisma.ingredient.create({ data: { name: t.name, emoji: "", sort: i } })).id;
  osh = await prisma.dish.create({
    data: { name: "Osh", category: "quyuq", cookTime: 100, forDinner: true, ingredients: { connect: [tagId["go'sht"], tagId.guruch].map((id) => ({ id })) } },
  });
  await prisma.recipeIngredient.createMany({ data: [{ dishId: osh.id, groupId: null, position: 0, name: "Guruch", amount: 600, unit: "g" }] });
  const g = await groups.createGroup({ id: "1", name: "Dilnoza" }, "Karimovlar");
  const s = await groups.joinByCode({ id: "2", name: "Sardor" }, g.group.code);
  const gb = await groups.createGroup({ id: "9", name: "Bobur" }, "Boshqa");
  cook = toActor(g.member);
  member = toActor(s.member);
  cookB = toActor(gb.member);
});
after(async () => {
  await prisma.$disconnect();
  db.cleanup();
});

describe("uydagi mahsulotlar (oila uchun umumiy, saqlanadigan)", () => {
  test("oshpaz saqlaydi, a'zo o'zgartira olmaydi lekin ko'radi; noto'g'ri id'lar tashlanadi; boshqa oila ko'rmaydi", async () => {
    assert.deepEqual((await pantry.setPantry(cook, [tagId.guruch, tagId["go'sht"], 99999, "x"])).sort(), [tagId.guruch, tagId["go'sht"]].sort());
    await assert.rejects(pantry.setPantry(member, [tagId.un]), status(403));
    assert.deepEqual((await pantry.getPantry(member)).sort(), [tagId.guruch, tagId["go'sht"]].sort(), "a'zo ham ko'radi");
    assert.deepEqual(await pantry.getPantry(cookB), []);
    await assert.rejects(pantry.setPantry(cook, "yo'q"), status(400));
    await pantry.setPantry(cook, []);
    assert.deepEqual(await pantry.getPantry(cook), []);
  });

  test("bozorlikda «Olindi» — mos teglar uydagi ro'yxatga avtomatik qo'shiladi (hatto a'zo bosganda ham)", async () => {
    for (const name of ["Mol go'shti", "Un", "Sut (yoki qaymoq)", "Piyoz"]) await shopping.addShoppingManual(cook, { name, amount: 1, unit: "dona" });
    const items = await shopping.getShopping(member);
    const pick = (n: string) => items.find((i) => i.name.startsWith(n))!.ids;
    await shopping.markBought(member, [...pick("Mol"), ...pick("Un"), ...pick("Piyoz")], true);
    assert.deepEqual((await pantry.getPantry(cook)).sort(), [tagId["go'sht"], tagId.un].sort(), "go'sht va un — ha; piyoz (tegsiz) — yo'q; sut hali olinmagan");
    await shopping.markBought(member, pick("Mol"), false);
    assert.equal((await pantry.getPantry(cook)).includes(tagId["go'sht"]), true, "belgini qaytarish ro'yxatdan olib tashlamaydi");
    await shopping.markBought(member, pick("Sut"), true);
    assert.equal((await pantry.getPantry(cook)).includes(tagId.sut), true);
    assert.deepEqual(await pantry.getPantry(cookB), [], "boshqa oilaning ro'yxati o'zgarmaydi");
  });

  test("«Ovqat tayyor»: faqat uydagi masalliqlar taklif qilinadi; bitta tugma bilan olib tashlanadi; a'zo qila olmaydi", async () => {
    await pantry.setPantry(cook, [tagId["go'sht"], tagId.guruch, tagId.un]);
    const { plan } = await plans.setPlan(cook, { date: today, meal: "kechki", dishId: osh.id });
    await plans.markReady(cook, plan.id);
    assert.deepEqual((await pantry.pantryOverlap(cook, osh.id)).map((x) => x.name).sort(), ["go'sht", "guruch"], "un — bu ovqatning tegi emas");
    await assert.rejects(pantry.consumeForDish(member, osh.id), status(403));
    assert.equal(await pantry.consumeForDish(cook, osh.id), 2);
    assert.deepEqual(await pantry.getPantry(cook), [tagId.un]);
    assert.deepEqual(await pantry.pantryOverlap(cook, osh.id), [], "olib tashlangach taklif yo'q");
    assert.deepEqual(await pantry.pantryOverlap(cook, null), []);
    await assert.rejects(pantry.consumeForDish(cookB, 424242), status(404));
  });

  test("saqlangan ro'yxat «Uyda nima bor?» filtriga boshlang'ich qiymat bo'ladi (kunlik sessiyaga bog'liq emas)", async () => {
    await pantry.setPantry(cook, [tagId["go'sht"], tagId.guruch]);
    const have = await pantry.getPantry(member); // ilova shuni /api/pantry dan oladi va /api/pick ga yuboradi
    const dishes = [{ id: osh.id, name: "Osh", category: "quyuq", cookTime: 100, season: "hamma", meals: ["kechki"], isFavorite: false, isHidden: false, isVerified: false, isOwn: false, hasOverride: false, servings: 4, priceLevel: 3, ingredients: [{ id: tagId["go'sht"], name: "go'sht", emoji: "" }, { id: tagId.guruch, name: "guruch", emoji: "" }] }];
    const ctx: PickContext = { now: new Date(), season: null, lastCooked: new Map(), yesterdayCategories: new Set() };
    const base: Omit<PickRequest, "have"> = { meals: [], categories: [], maxTime: null, light: false, cheap: false, meat: null, ignoreRecent: true, exclude: [] };
    assert.equal(choose(dishes as never, { ...base, have }, ctx).dish?.name, "Osh");
    assert.equal(choose(dishes as never, { ...base, have: [tagId.un] }, ctx).dish, null);
    assert.equal(addDays(today, 0), today);
  });
});