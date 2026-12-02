// Qo'shimchalar servislari: asosiy ro'yxatlardan chiqarib tashlash, reja, bozorlik, o'z qo'shimcha, "xohlayman":  npm test
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { HttpError } from "../lib/auth";
import { addDays, dayKey } from "../lib/dates";
import { EXTRA_KEYS } from "../lib/constants";
import { createTestDb, toActor } from "./helpers/db";

type Prisma = typeof import("../lib/db").prisma;
let prisma: Prisma;
let db: ReturnType<typeof createTestDb>;
let groups: typeof import("../lib/services/groups");
let plans: typeof import("../lib/services/plans");
let dishes: typeof import("../lib/services/dishes");
let extras: typeof import("../lib/services/extras");
let shopping: typeof import("../lib/services/shopping");
let stats: typeof import("../lib/services/stats");
let pick: typeof import("../lib/pick");

const today = dayKey(new Date());
const tomorrow = addDays(today, 1);
const status = (s: number) => (e: unknown) => e instanceof HttpError && e.status === s;
const req = { meals: [], categories: [], maxTime: null, have: [], light: false, cheap: false, meat: null, ignoreRecent: false, exclude: [] };

let cook: ReturnType<typeof toActor>, member: ReturnType<typeof toActor>, cookB: ReturnType<typeof toActor>;
let osh: { id: number };
let choy: { id: number }, olma: { id: number }, tort: { id: number };

before(async () => {
  db = createTestDb();
  process.env.SUPERADMIN_TELEGRAM_ID = "900";
  prisma = (await import("../lib/db")).prisma;
  groups = await import("../lib/services/groups");
  plans = await import("../lib/services/plans");
  dishes = await import("../lib/services/dishes");
  extras = await import("../lib/services/extras");
  shopping = await import("../lib/services/shopping");
  stats = await import("../lib/services/stats");
  pick = await import("../lib/pick");
  const { seedExtras } = await import("../prisma/seed-extras");
  await seedExtras(prisma);

  osh = await prisma.dish.create({ data: { name: "Osh (palov)", category: "quyuq", cookTime: 60, forLunch: true, forDinner: true, servings: 4 } });
  await prisma.recipeIngredient.create({ data: { dishId: osh.id, groupId: null, position: 0, name: "Guruch", amount: 600, unit: "g" } });
  const find = (name: string) => prisma.dish.findFirstOrThrow({ where: { name, groupId: null } });
  [choy, olma, tort] = [await find("Limonli choy"), await find("Olma"), await find("Tort")];

  const A = await groups.createGroup({ id: "101", name: "Dilnoza" }, "Karimovlar");
  const sardor = await groups.joinByCode({ id: "102", name: "Sardor" }, A.group.code);
  const B = await groups.createGroup({ id: "201", name: "Bobur" }, "Rahimovlar");
  cook = toActor(A.member);
  member = toActor(sardor.member);
  cookB = toActor(B.member);
});
after(async () => {
  await prisma.$disconnect();
  db.cleanup();
});

describe("asosiy ro'yxatlarga kirmaydi", () => {
  test("dishes ro'yxati, katalog ro'yxati, random va haftalik menyu", async () => {
    const list = await dishes.listDishes(cook);
    assert.ok(list.length >= 1);
    assert.ok(list.every((d) => !EXTRA_KEYS.includes(d.category)));
    assert.deepEqual((await dishes.listDishes({ ...cook, isSuper: true }, "catalog")).filter((d) => EXTRA_KEYS.includes(d.category)), []);
    for (let i = 0; i < 20; i++) {
      const r = await pick.pickDish(cook, req);
      if (r.dish) assert.ok(!EXTRA_KEYS.includes(r.dish.category));
    }
    const week = await pick.generateWeekMenu(cook, "kechki", today);
    assert.ok(week.every((d) => !d.dish || !EXTRA_KEYS.includes(d.dish.category)));
  });

  test("statistika va tarix; wishes ro'yxati", async () => {
    const now = new Date();
    await prisma.history.create({ data: { groupId: cook.groupId, dishId: choy.id, dishName: "Limonli choy", memberId: cook.memberId, cookedAt: now } });
    await prisma.history.create({ data: { groupId: cook.groupId, dishId: osh.id, dishName: "Osh (palov)", memberId: cook.memberId, cookedAt: now } });
    const st = await stats.monthStats(cook);
    assert.equal(st.total, 1);
    assert.ok(st.categories.every((c) => !EXTRA_KEYS.includes(c.category)));
    assert.ok((await stats.listHistory(cook)).every((h) => !h.category || !EXTRA_KEYS.includes(h.category)));
    await shopping.addWish(member, choy.id);
    await shopping.addWish(member, osh.id);
    assert.deepEqual((await shopping.listWishes(member)).map((w) => w.dishId), [osh.id]);
    await shopping.removeWish(member, osh.id);
    await shopping.removeWish(member, choy.id);
  });

  test("visibleDish qo'shimchani id bo'yicha topadi", async () => {
    assert.equal((await dishes.visibleDish(cook, olma.id)).name, "Olma");
  });
});

describe("reja va bozorlik", () => {
  test("setPlan qo'shimchalarni saqlaydi va DTO'da qaytaradi", async () => {
    const r = await plans.setPlan(cook, { date: tomorrow, meal: "kechki", dishId: osh.id, people: 4, drinkId: choy.id, fruitId: olma.id });
    assert.deepEqual(r.plan.drink, { id: choy.id, name: "Limonli choy", emoji: "🍋" });
    assert.equal(r.plan.fruit?.name, "Olma");
    assert.equal(r.plan.dessert, null);
    const listed = (await plans.listPlans(cook, tomorrow, tomorrow))[0];
    assert.equal(listed.drink?.id, choy.id);
  });

  test("bozorlikda qo'shimcha masalliqlari bor; kishi soniga qarab o'zgaradi; undefined = o'zgarishsiz", async () => {
    const names = (await shopping.getShopping(cook)).map((i) => i.name.toLowerCase());
    for (const n of ["guruch", "limon", "qora choy", "olma"]) assert.ok(names.includes(n), n);
    await plans.setPlan(cook, { date: tomorrow, meal: "kechki", dishId: osh.id, people: 8 });
    const olmaRow = (await shopping.getShopping(cook)).find((i) => i.name === "Olma")!;
    assert.equal(olmaRow.amount, 8);
    assert.equal((await plans.listPlans(cook, tomorrow, tomorrow))[0].drink?.id, choy.id);
  });

  test("olingan qatorlar qayta qurishda saqlanadi; null — olib tashlash", async () => {
    const items = await shopping.getShopping(cook);
    const lim = items.find((i) => i.name === "Limon")!;
    await shopping.markBought(cook, lim.ids, true);
    await plans.setPlan(cook, { date: tomorrow, meal: "kechki", dishId: osh.id, people: 8, drinkId: null, fruitId: null });
    const after = await shopping.getShopping(cook);
    assert.ok(after.some((i) => i.name === "Limon" && i.bought), "olingani qoladi");
    assert.ok(!after.some((i) => i.name === "Olma"));
    const p = (await plans.listPlans(cook, tomorrow, tomorrow))[0];
    assert.deepEqual([p.drink, p.fruit], [null, null]);
  });

  test("noto'g'ri tur, begona oila qo'shimchasi va a'zo — rad etiladi", async () => {
    const base = { date: tomorrow, meal: "tushlik", dishId: osh.id };
    await assert.rejects(plans.setPlan(cook, { ...base, drinkId: olma.id }), status(400));
    await assert.rejects(plans.setPlan(cook, { ...base, dessertId: 99999 }), status(404));
    const foreign = await extras.createExtra(cookB, { kind: "desert", name: "Boburning deserti" });
    await assert.rejects(plans.setPlan(cook, { ...base, dessertId: foreign.id }), status(404));
    await assert.rejects(plans.setPlan(member, { ...base, drinkId: choy.id }), status(403));
    const ok = await plans.setPlan(cook, { ...base, dessertId: tort.id });
    assert.equal(ok.plan.dessert?.name, "Tort");
  });

  test("saveWeek qo'shimchalarga tegmaydi", async () => {
    await plans.saveWeek(cook, "tushlik", [{ date: tomorrow, dishId: osh.id }]);
    assert.equal((await plans.listPlans(cook, tomorrow, tomorrow)).find((p) => p.meal === "tushlik")?.dessert?.name, "Tort");
  });
});

describe("o'z qo'shimchasi va xohlayman", () => {
  test("oshpaz o'z qo'shimchasini qo'shadi (masalliqlar bilan), noyob nom, a'zo qo'sha olmaydi", async () => {
    const e = await extras.createExtra(cook, {
      kind: "ichimlik",
      name: "Buvimning kompoti",
      emoji: "🍒",
      season: "qish",
      priceLevel: 1,
      ingredients: [{ name: "Olcha", amount: 300, unit: "g" }],
    });
    assert.deepEqual([e.kind, e.isOwn, e.emoji, e.season, e.priceLevel], ["ichimlik", true, "🍒", "qish", 1]);
    assert.equal(await prisma.recipeIngredient.count({ where: { dishId: e.id } }), 1);
    await assert.rejects(extras.createExtra(cook, { kind: "ichimlik", name: "Buvimning kompoti" }), status(409));
    await assert.rejects(extras.createExtra(cook, { kind: "meva", name: "Olma" }), status(409), "katalog nomi bilan to'qnashmasin");
    await assert.rejects(extras.createExtra(cook, { kind: "ichimlik", name: "X" }), status(400));
    await assert.rejects(extras.createExtra(cook, { kind: "taom", name: "Noto'g'ri tur" }), status(400));
    await assert.rejects(extras.createExtra(cook, { kind: "meva", name: "Xato birlik", ingredients: [{ name: "a", amount: 1, unit: "kg" }] }), status(400));
    await assert.rejects(extras.createExtra(member, { kind: "meva", name: "A'zo mevasi" }), status(403));
    assert.ok(!(await extras.listExtras(cookB, "ichimlik")).some((x) => x.id === e.id), "boshqa oila ko'rmaydi");
    assert.ok((await extras.listExtras(cook, "ichimlik")).some((x) => x.id === e.id));
  });

  test("ro'yxat tur bo'yicha; katalogni o'chirib bo'lmaydi, o'zinikini mumkin", async () => {
    const list = await extras.listExtras(cook, "meva");
    assert.ok(list.length >= 15 && list.every((x) => x.kind === "meva"));
    await assert.rejects(extras.listExtras(cook, "suyuq"), status(400));
    await assert.rejects(extras.deleteExtra(cook, olma.id), status(403));
    const own = (await extras.listExtras(cook, "ichimlik")).find((x) => x.isOwn)!;
    await assert.rejects(extras.deleteExtra(member, own.id), status(403));
    await assert.rejects(extras.deleteExtra(cookB, own.id), status(404));
    await extras.deleteExtra(cook, own.id);
    assert.ok(!(await extras.listExtras(cook, "ichimlik")).some((x) => x.id === own.id));
    await assert.rejects(extras.deleteExtra(cook, osh.id), status(404), "asosiy taom bu yo'l bilan o'chmaydi");
  });

  test("belgilar faqat o'zimniki; wantedBy/wishedByMe Wish qatorlaridan", async () => {
    await extras.setExtraPref(member, olma.id, { isFavorite: true });
    assert.equal((await extras.getExtra(member, olma.id)).isFavorite, true);
    assert.equal((await extras.getExtra(cook, olma.id)).isFavorite, false);
    await extras.setExtraPref(member, olma.id, { isHidden: true });
    const m = await extras.getExtra(member, olma.id);
    assert.deepEqual([m.isFavorite, m.isHidden], [false, true]);
    await assert.rejects(extras.setExtraPref(member, osh.id, { isFavorite: true }), status(404));

    await shopping.addWish(member, tort.id);
    const forCook = (await extras.listExtras(cook, "desert")).find((x) => x.id === tort.id)!;
    assert.deepEqual([forCook.wantedBy, forCook.wishedByMe], [["Sardor"], false]);
    const forMe = (await extras.listExtras(member, "desert")).find((x) => x.id === tort.id)!;
    assert.equal(forMe.wishedByMe, true);
    await shopping.removeWish(member, tort.id);
    assert.deepEqual((await extras.getExtra(member, tort.id)).wantedBy, []);
  });
});
