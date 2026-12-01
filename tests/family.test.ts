// Oila, rollar, ruxsatlar, retsept override, og'irliklar, ko'chirish — haqiqiy (vaqtinchalik) bazada:  npm test
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { HttpError } from "../lib/auth";
import { assertCan, can } from "../lib/access";
import { addDays, dayKey } from "../lib/dates";
import { createTestDb, toActor } from "./helpers/db";

type Prisma = typeof import("../lib/db").prisma;
let prisma: Prisma;
let db: ReturnType<typeof createTestDb>;
let groups: typeof import("../lib/services/groups");
let plans: typeof import("../lib/services/plans");
let dishes: typeof import("../lib/services/dishes");
let recipes: typeof import("../lib/services/recipes");
let shopping: typeof import("../lib/services/shopping");
let stats: typeof import("../lib/services/stats");
let pick: typeof import("../lib/pick");

const today = dayKey(new Date());
const forbidden = (status: number) => (e: unknown) => e instanceof HttpError && e.status === status;
const rejects403 = (p: Promise<unknown>) => assert.rejects(p, forbidden(403));
const rejects404 = (p: Promise<unknown>) => assert.rejects(p, forbidden(404));

let osh: { id: number }, mastava: { id: number };
// Oila A: Dilnoza (owner+oshpaz), Sardor (a'zo), Aziza (oshpaz). Oila B: Bobur (owner+oshpaz). Superadmin: 900
let A: Awaited<ReturnType<typeof groups.createGroup>>;
let cookA: ReturnType<typeof toActor>, memberA: ReturnType<typeof toActor>, cook2A: ReturnType<typeof toActor>;
let cookB: ReturnType<typeof toActor>;

before(async () => {
  db = createTestDb();
  process.env.SUPERADMIN_TELEGRAM_ID = "900";
  prisma = (await import("../lib/db")).prisma;
  groups = await import("../lib/services/groups");
  plans = await import("../lib/services/plans");
  dishes = await import("../lib/services/dishes");
  recipes = await import("../lib/services/recipes");
  shopping = await import("../lib/services/shopping");
  stats = await import("../lib/services/stats");
  pick = await import("../lib/pick");

  osh = await prisma.dish.create({ data: { name: "Osh (palov)", category: "quyuq", cookTime: 120, forLunch: true, forDinner: true, servings: 4 } });
  mastava = await prisma.dish.create({ data: { name: "Mastava", category: "suyuq", cookTime: 60, forLunch: true, forDinner: true } });
  await prisma.recipeIngredient.createMany({
    data: [
      { dishId: osh.id, groupId: null, position: 0, name: "Guruch", amount: 600, unit: "g" },
      { dishId: osh.id, groupId: null, position: 1, name: "Sabzi", amount: 4, unit: "dona" },
      { dishId: osh.id, groupId: null, position: 2, name: "Suv", amount: 900, unit: "ml" },
    ],
  });
  await prisma.recipeStep.createMany({
    data: [
      { dishId: osh.id, groupId: null, position: 0, text: "Guruchni yuving", minutes: null },
      { dishId: osh.id, groupId: null, position: 1, text: "Qovuring", minutes: 10 },
    ],
  });

  A = await groups.createGroup({ id: "101", name: "Dilnoza" }, "Karimovlar");
  const sardor = await groups.joinByCode({ id: "102", name: "Sardor" }, A.group.code);
  const aziza = await groups.joinByCode({ id: "103", name: "Aziza" }, A.group.code);
  const B = await groups.createGroup({ id: "201", name: "Bobur" }, "Rahimovlar");
  cookA = toActor(A.member);
  memberA = toActor(sardor.member);
  await groups.setMemberRole(cookA, aziza.member.id, "oshpaz");
  cook2A = toActor({ ...aziza.member, role: "oshpaz" });
  cookB = toActor(B.member);
});

after(async () => {
  await prisma.$disconnect();
  db.cleanup();
});

describe("oila kodi", () => {
  test("6 belgi, 0/O va 1/I yo'q, noto'g'ri kod rad etiladi", () => {
    for (let i = 0; i < 2000; i++) {
      const c = groups.generateCode();
      assert.match(c, /^[A-HJ-NP-Z2-9]{6}$/);
      assert.ok(!/[01OI]/.test(c));
    }
    assert.equal(groups.normalizeCode(" abc 234 "), "ABC234");
    assert.equal(groups.normalizeCode("ABC0EF"), null);
    assert.equal(groups.normalizeCode("ABCI23"), null);
    assert.equal(groups.normalizeCode("ABC12"), null);
  });

  test("qo'shilish: yangi a'zo «a'zo» roli bilan; ikkinchi oilaga qo'shilib bo'lmaydi", async () => {
    const m = await prisma.member.findFirstOrThrow({ where: { telegramId: "102" } });
    assert.equal(m.role, "azo");
    assert.equal(m.isOwner, false);
    const other = await prisma.group.findFirstOrThrow({ where: { name: "Rahimovlar" } });
    await assert.rejects(groups.joinByCode({ id: "102", name: "Sardor" }, other.code), forbidden(409));
    await assert.rejects(groups.createGroup({ id: "102", name: "Sardor" }, "Boshqa"), forbidden(409));
    await assert.rejects(groups.joinByCode({ id: "555", name: "X" }, "ZZZZZZ"), forbidden(404));
    assert.deepEqual(await groups.previewGroup(A.group.code), { name: "Karimovlar", members: 3, code: A.group.code });
  });
});

describe("rol ruxsatlari (serverda)", () => {
  test("ruxsat jadvali", () => {
    const cook = { role: "oshpaz" as const, isOwner: false, isSuper: false };
    const member = { role: "azo" as const, isOwner: false, isSuper: false };
    assert.equal(can(cook, "plan.write"), true);
    assert.equal(can(member, "plan.write"), false);
    assert.equal(can(member, "ready"), false);
    assert.equal(can({ ...member, isOwner: true }, "members.manage"), true, "owner oshpaz bo'lmasa ham a'zolarni boshqaradi");
    assert.equal(can({ ...member, isOwner: true }, "plan.write"), false, "owner a'zo bo'lsa rejani belgilay olmaydi");
    assert.equal(can(cook, "catalog.write"), false);
    assert.equal(can({ ...member, isSuper: true }, "catalog.write"), true);
    assert.throws(() => assertCan(member, "shopping.manage"), forbidden(403));
  });

  test("a'zo rejani belgilay/o'zgartira/o'chira olmaydi, oshpaz oladi", async () => {
    await rejects403(plans.setPlan(memberA, { date: today, meal: "kechki", dishId: osh.id }));
    const r = await plans.setPlan(cookA, { date: today, meal: "kechki", dishId: osh.id, cookId: cookA.memberId });
    assert.equal(r.kind, "new");
    assert.equal(r.plan.cookName, "Dilnoza");
    assert.equal(r.plan.people, 3, "kishi soni = a'zolar soni");
    await rejects403(plans.setPlan(memberA, { date: today, meal: "kechki", dishId: mastava.id }));
    await rejects403(plans.deletePlan(memberA, r.plan.id));
    await rejects403(plans.markReady(memberA, r.plan.id));
    const changed = await plans.setPlan(cook2A, { date: today, meal: "kechki", dishId: mastava.id, cookId: cook2A.memberId });
    assert.equal(changed.kind, "changed");
    assert.equal(changed.previous?.dishName, "Osh (palov)");
    await plans.deletePlan(cookA, r.plan.id);
  });

  test("a'zo taom/retsept/tekshirish/bozorlik/tarixni boshqara olmaydi", async () => {
    const body = { name: "Yangi", category: "salat", cookTime: 10, season: "hamma", meals: ["kechki"], ingredientIds: [] };
    await rejects403(dishes.createDish(memberA, body));
    await rejects403(recipes.saveRecipe(memberA, osh.id, { servings: 4, items: [], steps: [{ text: "x" }] }));
    await rejects403(recipes.revertRecipe(memberA, osh.id));
    await rejects403(dishes.setVerified(memberA, osh.id, true));
    await rejects403(shopping.addShoppingManual(memberA, { name: "Non", amount: 1, unit: "dona" }));
    await rejects403(shopping.clearBought(memberA));
    await rejects403(shopping.removeShoppingItems(memberA, [1]));
    await rejects403(pick.pickDish(memberA, { meals: [], categories: [], maxTime: null, have: [], light: false, cheap: false, meat: null, ignoreRecent: false, exclude: [] }));
    await rejects403(pick.generateWeekMenu(memberA, "kechki"));
  });

  test("a'zo ovoz berishi, xohlashi, ❤️/🚫 va 'olindi' belgilashi mumkin", async () => {
    const { plan } = await plans.setPlan(cookA, { date: today, meal: "tushlik", dishId: osh.id });
    const v = await plans.castVote(memberA, plan.id, 1);
    assert.deepEqual(v.up.map((x) => x.name), ["Sardor"]);
    assert.equal(v.myVote, 1);
    assert.equal((await plans.castVote(memberA, plan.id, 1)).up.length, 0, "qayta bossa bekor qilinadi");
    assert.equal((await plans.castVote(memberA, plan.id, -1)).down.length, 1);
    assert.equal((await plans.castVote(cookA, plan.id, -1)).down.length, 2);
    await assert.rejects(plans.castVote(memberA, plan.id, 5), forbidden(400));
    assert.equal((await shopping.addWish(memberA, mastava.id)).created, true);
    assert.equal((await shopping.addWish(memberA, mastava.id)).created, false, "ikkinchi marta — yangi so'rov emas");
    await dishes.setPref(memberA, osh.id, { isFavorite: true });
    const items = await shopping.getShopping(memberA);
    assert.ok(items.length > 0);
    await shopping.markBought(memberA, items[0].ids, true);
    const after = await shopping.getShopping(memberA);
    assert.equal(after.find((i) => i.bought)?.boughtByName, "Sardor");
    await plans.deletePlan(cookA, plan.id);
  });

  test("a'zolarni boshqarish faqat owner'da; oxirgi oshpazni tushirib bo'lmaydi", async () => {
    const sardor = await prisma.member.findFirstOrThrow({ where: { telegramId: "102" } });
    await rejects403(groups.setMemberRole(memberA, sardor.id, "oshpaz"));
    await rejects403(groups.kickMember(cook2A, sardor.id));
    await rejects403(groups.regenerateCode(cook2A));
    await rejects403(groups.renameGroup(memberA, "Hack"));
    const newCode = await groups.regenerateCode(cookA);
    assert.notEqual(newCode, A.group.code);
    A.group.code = newCode;
    await groups.setMemberRole(cookA, cook2A.memberId, "azo");
    await assert.rejects(groups.setMemberRole(cookA, cookA.memberId, "azo"), forbidden(400), "yagona oshpaz tushirilmaydi");
    await groups.setMemberRole(cookA, cook2A.memberId, "oshpaz");
  });
});

describe("oilalar bir-biridan ajratilgan", () => {
  test("boshqa oila rejasi, ovozi, bozorligi, tarixi va a'zolari ko'rinmaydi", async () => {
    const { plan } = await plans.setPlan(cookA, { date: today, meal: "nonushta", dishId: osh.id });
    await rejects404(plans.getPlan(cookB, plan.id));
    await rejects404(plans.castVote(cookB, plan.id, 1));
    await rejects404(plans.markReady(cookB, plan.id));
    await rejects404(plans.deletePlan(cookB, plan.id));
    assert.deepEqual(await plans.listPlans(cookB, today, today), []);
    assert.deepEqual(await shopping.getShopping(cookB), []);
    const aItems = await prisma.shoppingItem.findMany({ where: { groupId: cookA.groupId } });
    const boughtBefore = await prisma.shoppingItem.count({ where: { groupId: cookA.groupId, bought: true } });
    await shopping.markBought(cookB, aItems.map((i) => i.id), true);
    assert.equal(await prisma.shoppingItem.count({ where: { groupId: cookA.groupId, bought: true } }), boughtBefore, "boshqa oila qatorlariga tegmaydi");
    await shopping.removeShoppingItems(cookB, aItems.map((i) => i.id));
    assert.equal(await prisma.shoppingItem.count({ where: { groupId: cookA.groupId } }), aItems.length);
    const sardor = await prisma.member.findFirstOrThrow({ where: { telegramId: "102" } });
    await rejects404(groups.kickMember(cookB, sardor.id));
    await rejects404(groups.setMemberRole(cookB, sardor.id, "oshpaz"));
    const g = await groups.getGroup(cookB);
    assert.deepEqual(g.members.map((m) => m.name), ["Bobur"]);
    await plans.deletePlan(cookA, plan.id);
  });

  test("oilaning o'z taomi boshqa oilaga ko'rinmaydi va tahrirlanmaydi", async () => {
    const own = await dishes.createDish(cookA, { name: "Buvimning oshi", category: "quyuq", cookTime: 90, season: "hamma", meals: ["tushlik"], ingredientIds: [] });
    assert.equal(own.isOwn, true);
    assert.ok((await dishes.listDishes(cookA)).some((d) => d.id === own.id));
    assert.ok(!(await dishes.listDishes(cookB)).some((d) => d.id === own.id));
    await rejects404(recipes.getRecipe(cookB, own.id));
    await rejects404(dishes.setPref(cookB, own.id, { isFavorite: true }));
    await rejects404(shopping.addWish(cookB, own.id));
    await rejects404(plans.setPlan(cookB, { date: today, meal: "kechki", dishId: own.id }));
    await rejects404(dishes.deleteDish(cookB, own.id));
    await assert.rejects(dishes.createDish(cookA, { name: "Osh (palov)", category: "quyuq", cookTime: 90, season: "hamma", meals: ["tushlik"], ingredientIds: [] }), forbidden(409), "katalog nomini takrorlab bo'lmaydi");
    await dishes.deleteDish(cookA, own.id);
  });

  test("superadmin hech qanday oilaning ichini ko'rmaydi; katalog faqat unga", async () => {
    const S = await groups.createGroup({ id: "900", name: "Admin" }, "Adminlar");
    const sup = toActor(S.member, true);
    const { plan } = await plans.setPlan(cookA, { date: today, meal: "nonushta", dishId: osh.id });
    await rejects404(plans.getPlan(sup, plan.id));
    await rejects404(plans.castVote(sup, plan.id, 1));
    assert.deepEqual(await plans.listPlans(sup, today, today), []);
    assert.deepEqual((await groups.getGroup(sup)).members.map((m) => m.name), ["Dilnoza".replace("Dilnoza", "Test")].slice(0, 0).concat(["900"].length ? [S.member.name] : []));
    await rejects403(dishes.listDishes(cookA, "catalog"));
    await rejects403(dishes.createDish(cookA, { name: "Katalogga", category: "salat", cookTime: 5, season: "hamma", meals: ["kechki"], ingredientIds: [] }, "catalog"));
    await rejects403(recipes.saveRecipe(cookA, osh.id, { servings: 4, items: [], steps: [{ text: "x" }] }, "catalog"));
    const cat = await dishes.listDishes(sup, "catalog");
    assert.ok(cat.length >= 2 && cat.every((d) => !d.isOwn));
    const created = await dishes.createDish(sup, { name: "Katalog taomi", category: "salat", cookTime: 5, season: "hamma", meals: ["kechki"], ingredientIds: [] }, "catalog");
    assert.ok((await dishes.listDishes(cookA)).some((d) => d.id === created.id), "katalogga qo'shilgan taom oilalarda ko'rinadi");
    await rejects403(dishes.updateDish(cookA, created.id, { name: "Buzildi", category: "salat", cookTime: 5, season: "hamma", meals: ["kechki"], ingredientIds: [] }));
    await dishes.deleteDish(sup, created.id, "catalog");
    await plans.deletePlan(cookA, plan.id);
    await groups.leaveGroup(sup);
  });
});

describe("oiladan chiqish", () => {
  test("a'zo o'zi chiqadi; owner chiqsa egalik oshpazga o'tadi; yolg'iz owner chiqsa oila o'chadi", async () => {
    const g = await groups.createGroup({ id: "301", name: "Egasi" }, "Vaqtincha");
    const gm = await groups.joinByCode({ id: "302", name: "A'zo" }, g.group.code);
    const gc = await groups.joinByCode({ id: "303", name: "Oshpaz" }, g.group.code);
    const owner = toActor(g.member);
    await groups.setMemberRole(owner, gc.member.id, "oshpaz");
    await groups.leaveGroup(toActor(gm.member));
    assert.equal(await prisma.member.count({ where: { telegramId: "302" } }), 0);
    const r = await groups.leaveGroup(owner);
    assert.equal(r.deletedGroup, false);
    assert.equal(r.newOwnerId, gc.member.id);
    const newOwner = await prisma.member.findUniqueOrThrow({ where: { id: gc.member.id } });
    assert.equal(newOwner.isOwner, true);
    assert.equal(newOwner.role, "oshpaz");
    const last = await groups.leaveGroup(toActor(newOwner));
    assert.equal(last.deletedGroup, true);
    assert.equal(await prisma.group.count({ where: { id: g.group.id } }), 0);
  });

  test("owner chiqarib yuborgan a'zo oiladan chiqadi", async () => {
    const g = await groups.createGroup({ id: "311", name: "Egasi" }, "Kick");
    const m = await groups.joinByCode({ id: "312", name: "Chiqariladi" }, g.group.code);
    await assert.rejects(groups.kickMember(toActor(g.member), g.member.id), forbidden(400));
    await groups.kickMember(toActor(g.member), m.member.id);
    assert.equal(await prisma.member.count({ where: { telegramId: "312" } }), 0);
    await groups.leaveGroup(toActor(g.member));
  });
});

describe("retsept override va asl holatga qaytarish", () => {
  const newRecipe = { servings: 6, items: [{ name: "Guruch", amount: 900, unit: "g" }, { name: "Qo'zi go'shti", amount: 1, unit: "bosh" }], steps: [{ text: "Bizning usul", minutes: 7 }, { text: "Dimlang" }] };

  test("katalog retseptini oila o'zgartirsa nusxa yaratiladi, asosiysi va boshqa oila o'zgarmaydi", async () => {
    const baseBefore = await recipes.getRecipe(cookA, osh.id);
    assert.equal(baseBefore.isOverride, false);
    assert.equal(baseBefore.steps.length, 2);

    const saved = await recipes.saveRecipe(cookA, osh.id, newRecipe);
    assert.equal(saved.isOverride, true);
    assert.equal(saved.servings, 6);
    assert.deepEqual(saved.steps.map((s) => s.text), ["Bizning usul", "Dimlang"]);
    assert.equal(saved.dish.hasOverride, true);

    // Boshqa oila va asosiy retsept — o'zgarmagan
    const otherView = await recipes.getRecipe(cookB, osh.id);
    assert.equal(otherView.isOverride, false);
    assert.deepEqual(otherView.steps.map((s) => s.text), ["Guruchni yuving", "Qovuring"]);
    assert.equal(otherView.servings, 4);
    assert.equal(await prisma.recipeStep.count({ where: { dishId: osh.id, groupId: null } }), 2);
    assert.equal(await prisma.dish.count({ where: { name: "Osh (palov)" } }), 1, "taomning nusxasi yaratilmaydi");
    // Oila a'zosi ham override'ni ko'radi
    assert.equal((await recipes.getRecipe(memberA, osh.id)).isOverride, true);
    // Bozorlik override'ga qarab hisoblanadi
    const { plan } = await plans.setPlan(cookA, { date: addDays(today, 3), meal: "kechki", dishId: osh.id, people: 6 });
    const items = await shopping.getShopping(cookA);
    assert.equal(items.find((i) => i.name === "Guruch")?.amount, 900);
    assert.ok(items.some((i) => i.name === "Qo'zi go'shti"));
    await plans.deletePlan(cookA, plan.id);
  });

  test("«Asl retseptga qaytarish» — faqat shu oilaning nusxasi o'chadi", async () => {
    const r = await recipes.revertRecipe(cookA, osh.id);
    assert.equal(r.isOverride, false);
    assert.equal(r.servings, 4);
    assert.deepEqual(r.steps.map((s) => s.text), ["Guruchni yuving", "Qovuring"]);
    assert.equal(await prisma.recipeStep.count({ where: { dishId: osh.id, groupId: cookA.groupId } }), 0);
    assert.equal((await dishes.listDishes(cookA)).find((d) => d.id === osh.id)?.hasOverride, false);
  });

  test("katalog retsepti bo'shatilsa — asl retseptga qaytish; oilaning o'z taomida bunday emas", async () => {
    await recipes.saveRecipe(cookA, osh.id, newRecipe);
    const r = await recipes.saveRecipe(cookA, osh.id, { servings: 4, items: [], steps: [] });
    assert.equal(r.isOverride, false);
    const own = await dishes.createDish(cookA, { name: "Uy taomi", category: "quyuq", cookTime: 30, season: "hamma", meals: ["kechki"], ingredientIds: [] });
    const rec = await recipes.saveRecipe(cookA, own.id, { servings: 2, items: [{ name: "Kartoshka", amount: 3, unit: "dona" }], steps: [{ text: "Qovuring" }] });
    assert.equal(rec.isOverride, false, "o'z taomi — override emas");
    assert.equal(rec.servings, 2);
    await assert.rejects(recipes.revertRecipe(cookA, own.id), forbidden(400));
    await dishes.deleteDish(cookA, own.id);
  });

  test("superadmin katalog retseptini o'zgartirsa — hamma oila yangisini ko'radi, override'i borlar o'zinikini", async () => {
    const sup = toActor({ id: 0, groupId: 0, telegramId: "900", name: "Admin", role: "azo", isOwner: false }, true);
    await recipes.saveRecipe(cookA, mastava.id, newRecipe);
    await recipes.saveRecipe(sup, mastava.id, { servings: 4, items: [{ name: "Un", amount: 1, unit: "g" }], steps: [{ text: "Asosiy yangi" }] }, "catalog");
    assert.equal((await recipes.getRecipe(cookB, mastava.id)).steps[0].text, "Asosiy yangi");
    assert.equal((await recipes.getRecipe(cookA, mastava.id)).steps[0].text, "Bizning usul");
    await recipes.revertRecipe(cookA, mastava.id);
    assert.equal((await recipes.getRecipe(cookA, mastava.id)).steps[0].text, "Asosiy yangi");
  });

  test("«Tekshirildi» oila bo'yicha", async () => {
    await dishes.setVerified(cookA, osh.id, true);
    assert.equal((await dishes.listDishes(cookA)).find((d) => d.id === osh.id)?.isVerified, true);
    assert.equal((await dishes.listDishes(cookB)).find((d) => d.id === osh.id)?.isVerified, false);
    assert.equal((await recipes.getRecipe(memberA, osh.id)).dish.isVerified, true);
  });
});

describe("oila bo'yicha tanlash konteksti", () => {
  test("❤️/🚫 har a'zoniki alohida; kontekstda oila bo'yicha yig'iladi", async () => {
    await dishes.setPref(cookA, mastava.id, { isFavorite: true });
    await dishes.setPref(memberA, mastava.id, { isHidden: true });
    assert.equal((await dishes.listDishes(cookA)).find((d) => d.id === mastava.id)?.isFavorite, true);
    assert.equal((await dishes.listDishes(memberA)).find((d) => d.id === mastava.id)?.isHidden, true);
    assert.equal((await dishes.listDishes(memberA)).find((d) => d.id === mastava.id)?.isFavorite, false);
    assert.equal((await dishes.listDishes(cookB)).find((d) => d.id === mastava.id)?.isFavorite, false);

    const ctxA = await pick.buildContext(cookA.groupId);
    assert.equal(ctxA.memberCount, 3);
    assert.equal(ctxA.favCounts?.get(mastava.id), 1);
    assert.deepEqual(ctxA.dislikers?.get(mastava.id), ["Sardor"]);
    const ctxB = await pick.buildContext(cookB.groupId);
    assert.equal(ctxB.favCounts?.size, 0);
    assert.equal(ctxB.dislikers?.size, 0);
    // ❤️ bosilsa 🚫 o'chadi va aksincha
    await dishes.setPref(memberA, mastava.id, { isFavorite: true });
    assert.equal((await pick.buildContext(cookA.groupId)).dislikers?.size, 0);
  });

  test("tanlashda xohlanganlar ×2, tarix oila bo'yicha; 'Ovqat tayyor' xohlashni bajaradi", async () => {
    await shopping.addWish(memberA, osh.id);
    let ctx = await pick.buildContext(cookA.groupId);
    assert.deepEqual(ctx.wished?.get(osh.id), ["Sardor"]);
    assert.equal((await shopping.listWishes(cookA)).find((w) => w.dishId === osh.id)?.members[0].name, "Sardor");
    assert.equal((await shopping.listWishes(cookB)).length, 0, "boshqa oila so'rovlarini ko'rmaydi");

    const { plan } = await plans.setPlan(cookA, { date: today, meal: "kechki", dishId: osh.id, cookId: cook2A.memberId });
    const done = await plans.markReady(cookA, plan.id);
    assert.equal(done.status, "tayyor");
    await assert.rejects(plans.markReady(cookA, plan.id), forbidden(409));
    await assert.rejects(plans.setPlan(cookA, { date: today, meal: "kechki", dishId: mastava.id }), forbidden(409), "tayyor rejani o'zgartirib bo'lmaydi");

    const hist = await stats.listHistory(cookA);
    assert.equal(hist[0].dishName, "Osh (palov)");
    assert.equal(hist[0].cookName, "Aziza", "tarixga pishiruvchi yoziladi");
    assert.deepEqual(await stats.listHistory(cookB), []);
    ctx = await pick.buildContext(cookA.groupId);
    assert.equal(ctx.wished?.has(osh.id), false, "so'rov bajarilgan");
    assert.ok(ctx.lastCooked.has(osh.id), "takrorlanmaslik oila tarixi bo'yicha");
    assert.equal((await pick.buildContext(cookB.groupId)).lastCooked.size, 0);
    assert.ok(!(await shopping.listWishes(cookA)).some((w) => w.dishId === osh.id), "bajarilgan so'rov ro'yxatdan ketdi");
    assert.equal(await prisma.shoppingItem.count({ where: { planId: plan.id, bought: false } }), 0, "tayyor ovqatning olinmagan masalliqlari tozalandi");

    await rejects403(stats.deleteHistory(memberA, hist[0].id));
    await rejects404(stats.deleteHistory(cookB, hist[0].id));
    const st = await stats.monthStats(cookA);
    assert.equal(st.total, 1);
    assert.deepEqual(st.cooks, [{ name: "Aziza", count: 1 }]);
    assert.equal(st.topDishes[0].name, "Osh (palov)");
    assert.equal((await stats.monthStats(cookB)).total, 0);
  });

  test("bozorlik: reja belgilanganda qo'shiladi, o'zgarganda olinmaganlari almashadi, olinganlari qoladi", async () => {
    const d = addDays(today, 5);
    const { plan } = await plans.setPlan(cookA, { date: d, meal: "tushlik", dishId: osh.id, people: 8 });
    let items = await shopping.getShopping(cookA);
    assert.equal(items.find((i) => i.name === "Guruch")?.amount, 1200, "8 kishi: 600 × 2");
    assert.equal(items.find((i) => i.name === "Sabzi")?.amount, 8);
    assert.ok(!items.some((i) => i.name === "Suv"), "suv bozorlikka tushmaydi");
    await shopping.markBought(cookA, items.find((i) => i.name === "Guruch")!.ids, true);
    await plans.setPlan(cookA, { date: d, meal: "tushlik", dishId: mastava.id, people: 4 });
    items = await shopping.getShopping(cookA);
    assert.ok(items.some((i) => i.name === "Guruch" && i.bought), "olingan qator qoldi");
    assert.ok(!items.some((i) => i.name === "Sabzi"), "olinmagan eski masalliqlar olib tashlandi");
    await shopping.addShoppingManual(cookA, { name: "Non", amount: 2, unit: "dona" });
    assert.ok((await shopping.clearBought(cookA)) >= 1);
    assert.equal((await shopping.getShopping(cookA)).filter((i) => i.bought).length, 0, "olinganlar tozalandi");
    await plans.deletePlan(cookA, plan.id);
    assert.ok((await shopping.getShopping(cookA)).some((i) => i.name === "Non"), "qo'lda qo'shilgan o'chmaydi");
  });
});

describe("haftalik menyu", () => {
  test("generatsiya: 7 kun, takrorlanmaydi; saqlash: har kun o'z sanasida reja; tayyor kun o'tkazib yuboriladi", async () => {
    for (let i = 0; i < 8; i++) await prisma.dish.create({ data: { name: `Hafta ${i}`, category: i % 2 ? "suyuq" : "quyuq", cookTime: 30, forDinner: true } });
    const week = await pick.generateWeekMenu(cookA, "kechki", today);
    assert.equal(week.length, 7);
    assert.equal(week[0].date, today);
    assert.equal(new Set(week.map((w) => w.dish?.id)).size, 7);
    const res = await plans.saveWeek(cookA, "kechki", week.map((w) => ({ date: w.date, dishId: w.dish!.id })));
    assert.equal(res.length, 7);
    const saved = await plans.listPlans(cookA, today, addDays(today, 6));
    assert.equal(saved.filter((p) => p.meal === "kechki").length, 7);
    // Bugungi kechki — avval tayyor qilingan edi → o'tkazib yuboriladi
    assert.equal(res.find((r) => r.date === today)?.kind, "skipped");
    await rejects403(plans.saveWeek(memberA, "kechki", []));
  });
});

describe("eski ma'lumotni SUPERADMIN birinchi oilasiga ko'chirish", () => {
  test("oddiy foydalanuvchi oilasi eski ma'lumotga tegmaydi; superadmin yaratganda hammasi o'tadi", async () => {
    const legacy = await prisma.dish.create({ data: { name: "Eski sevimli", category: "quyuq", cookTime: 30, forDinner: true, legacyFavorite: true, legacyVerified: true } });
    const legacyHidden = await prisma.dish.create({ data: { name: "Eski yoqmaydi", category: "salat", cookTime: 10, forDinner: true, legacyHidden: true } });
    await prisma.history.createMany({ data: [{ dishId: legacy.id, dishName: "Eski sevimli", groupId: null }, { dishId: null, dishName: "O'chirilgan eski", groupId: null }] });

    await groups.createGroup({ id: "701", name: "Oddiy" }, "Oddiylar");
    assert.equal(await prisma.history.count({ where: { groupId: null } }), 2, "oddiy foydalanuvchi eski tarixni olmaydi");
    assert.equal((await prisma.dish.findUniqueOrThrow({ where: { id: legacy.id } })).legacyFavorite, true);

    process.env.SUPERADMIN_TELEGRAM_ID = "901";
    const S = await groups.createGroup({ id: "901", name: "Superadmin" }, "Bizning oila");
    assert.deepEqual(S.migrated, { prefs: 2, history: 2 });
    const sup = toActor(S.member, true);
    const list = await dishes.listDishes(sup);
    assert.equal(list.find((d) => d.id === legacy.id)?.isFavorite, true);
    assert.equal(list.find((d) => d.id === legacy.id)?.isVerified, true);
    assert.equal(list.find((d) => d.id === legacyHidden.id)?.isHidden, true);
    assert.equal((await stats.listHistory(sup)).length, 2);
    assert.equal(await prisma.history.count({ where: { groupId: null } }), 0);
    assert.equal((await prisma.dish.findUniqueOrThrow({ where: { id: legacy.id } })).legacyFavorite, false);
    // Oddiy oilalar ko'chirilgan belgilarni ko'rmaydi
    assert.equal((await dishes.listDishes(cookA)).find((d) => d.id === legacy.id)?.isFavorite, false);
    assert.equal((await stats.listHistory(cookA)).some((h) => h.dishName === "Eski sevimli"), false);
  });
});